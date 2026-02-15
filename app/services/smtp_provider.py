import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
from typing import List, Optional, Dict, Any
import asyncio
from functools import wraps

from app.services.email_provider import EmailProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


def async_retry(max_retries: int = 2, delay: int = 5):
    """Decorator for async retry logic"""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            last_exception = None
            for attempt in range(max_retries + 1):
                try:
                    return await func(*args, **kwargs)
                except Exception as e:
                    last_exception = e
                    if attempt < max_retries:
                        logger.warning(
                            f"Attempt {attempt + 1} failed: {str(e)}. "
                            f"Retrying in {delay} seconds..."
                        )
                        await asyncio.sleep(delay)
                    else:
                        logger.error(f"All {max_retries + 1} attempts failed: {str(e)}")
            raise last_exception
        return wrapper
    return decorator


class SMTPEmailProvider(EmailProvider):
    """SMTP implementation of EmailProvider"""
    
    def __init__(self):
        self.smtp_host = settings.SMTP_HOST
        self.smtp_port = settings.SMTP_PORT
        self.smtp_user = settings.SMTP_USER
        self.smtp_password = settings.SMTP_PASSWORD
        self.smtp_tls = settings.SMTP_TLS
        self.smtp_ssl = settings.SMTP_SSL
        self.default_from_email = settings.DEFAULT_FROM_EMAIL
        self.default_from_name = settings.DEFAULT_FROM_NAME
    
    def _create_smtp_connection(self):
        """Create and return an SMTP connection"""
        try:
            if self.smtp_ssl:
                server = smtplib.SMTP_SSL(self.smtp_host, self.smtp_port)
            else:
                server = smtplib.SMTP(self.smtp_host, self.smtp_port)
                if self.smtp_tls:
                    server.starttls()
            
            server.login(self.smtp_user, self.smtp_password)
            logger.info("SMTP connection established successfully")
            return server
        except Exception as e:
            logger.error(f"Failed to create SMTP connection: {str(e)}")
            raise
    
    @async_retry(max_retries=settings.EMAIL_MAX_RETRIES, delay=settings.EMAIL_RETRY_DELAY)
    async def send_email(
        self,
        subject: str,
        recipient: str,
        html_body: str,
        text_body: str,
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
        sender_email: Optional[str] = None,
        sender_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Send email via SMTP"""
        
        try:
            # Create message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = f"{sender_name or self.default_from_name} <{sender_email or self.default_from_email}>"
            msg['To'] = recipient
            
            if cc:
                msg['Cc'] = ', '.join(cc)
            if bcc:
                msg['Bcc'] = ', '.join(bcc)
            
            # Attach text and HTML parts
            part1 = MIMEText(text_body, 'plain')
            part2 = MIMEText(html_body, 'html')
            msg.attach(part1)
            msg.attach(part2)
            
            # Attach files if any
            if attachments:
                for attachment in attachments:
                    part = MIMEBase('application', 'octet-stream')
                    part.set_payload(attachment['content'])
                    encoders.encode_base64(part)
                    part.add_header(
                        'Content-Disposition',
                        f"attachment; filename= {attachment['filename']}"
                    )
                    msg.attach(part)
            
            # Prepare recipient list
            recipients = [recipient]
            if cc:
                recipients.extend(cc)
            if bcc:
                recipients.extend(bcc)
            
            # Send email in thread pool to avoid blocking
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None,
                self._send_via_smtp,
                msg,
                recipients
            )
            
            logger.info(f"Email sent successfully to {recipient}")
            return {
                "success": True,
                "message_id": msg['Message-ID'] if 'Message-ID' in msg else None
            }
            
        except Exception as e:
            logger.error(f"Failed to send email: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    def _send_via_smtp(self, msg: MIMEMultipart, recipients: List[str]):
        """Synchronous SMTP send (called in executor)"""
        server = self._create_smtp_connection()
        try:
            server.send_message(msg, to_addrs=recipients)
        finally:
            server.quit()
    
    async def verify_connection(self) -> bool:
        """Verify SMTP connection"""
        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, self._test_connection)
            return True
        except Exception as e:
            logger.error(f"SMTP connection verification failed: {str(e)}")
            return False
    
    def _test_connection(self):
        """Test SMTP connection synchronously"""
        server = self._create_smtp_connection()
        server.quit()
