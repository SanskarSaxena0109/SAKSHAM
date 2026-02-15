import logging
from typing import Optional, List
from datetime import datetime
from jinja2 import Environment, FileSystemLoader, select_autoescape
import os
from pathlib import Path

from app.services.email_provider import EmailProvider
from app.services.smtp_provider import SMTPEmailProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """
    High-level email service that handles template rendering and email sending.
    Uses dependency injection for the email provider (SMTP, SendGrid, etc.)
    """
    
    def __init__(self, provider: Optional[EmailProvider] = None):
        self.provider = provider or SMTPEmailProvider()
        
        # Set up Jinja2 template environment
        template_dir = Path(__file__).parent.parent / "templates" / "emails"
        self.jinja_env = Environment(
            loader=FileSystemLoader(str(template_dir)),
            autoescape=select_autoescape(['html', 'xml'])
        )
    
    def _render_template(self, template_name: str, context: dict) -> tuple[str, str]:
        """
        Render both HTML and text versions of a template.
        
        Returns:
            Tuple of (html_content, text_content)
        """
        try:
            # Render HTML version
            html_template = self.jinja_env.get_template(f"{template_name}.html")
            html_content = html_template.render(**context)
            
            # Render text version
            try:
                text_template = self.jinja_env.get_template(f"{template_name}.txt")
                text_content = text_template.render(**context)
            except Exception:
                # Fallback: strip HTML tags for plain text
                import re
                text_content = re.sub('<[^<]+?>', '', html_content)
            
            return html_content, text_content
            
        except Exception as e:
            logger.error(f"Template rendering failed: {str(e)}")
            raise
    
    async def send_alert_email(
        self,
        recipient: str,
        subject: str,
        message: str,
        priority: str = "normal",
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
    ) -> dict:
        """Send an alert email"""
        
        context = {
            "subject": subject,
            "message": message,
            "priority": priority,
            "app_name": settings.APP_NAME,
            "current_year": datetime.now().year,
        }
        
        html_body, text_body = self._render_template("alert", context)
        
        return await self.provider.send_email(
            subject=f"[{priority.upper()}] {subject}",
            recipient=recipient,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
            bcc=bcc,
        )
    
    async def send_payment_link_email(
        self,
        recipient: str,
        payment_url: str,
        amount: float,
        currency: str,
        due_date: datetime,
        invoice_number: Optional[str] = None,
        customer_name: Optional[str] = None,
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
    ) -> dict:
        """Send a payment link email"""
        
        context = {
            "customer_name": customer_name or "Valued Customer",
            "payment_url": payment_url,
            "amount": f"{amount:,.2f}",
            "currency": currency,
            "due_date": due_date.strftime("%B %d, %Y"),
            "invoice_number": invoice_number or "N/A",
            "app_name": settings.APP_NAME,
            "current_year": datetime.now().year,
        }
        
        html_body, text_body = self._render_template("payment_link", context)
        
        subject = f"Payment Due: {currency} {amount:,.2f}"
        if invoice_number:
            subject += f" - Invoice #{invoice_number}"
        
        return await self.provider.send_email(
            subject=subject,
            recipient=recipient,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
            bcc=bcc,
        )
    
    async def send_notice_email(
        self,
        recipient: str,
        subject: str,
        notice_title: str,
        notice_body: str,
        effective_date: Optional[datetime] = None,
        reference_number: Optional[str] = None,
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
    ) -> dict:
        """Send a formal notice email"""
        
        context = {
            "notice_title": notice_title,
            "notice_body": notice_body,
            "effective_date": effective_date.strftime("%B %d, %Y") if effective_date else None,
            "reference_number": reference_number,
            "app_name": settings.APP_NAME,
            "current_year": datetime.now().year,
        }
        
        html_body, text_body = self._render_template("notice", context)
        
        return await self.provider.send_email(
            subject=subject,
            recipient=recipient,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
            bcc=bcc,
        )
    
    async def send_action_email(
        self,
        recipient: str,
        subject: str,
        message: str,
        action_url: str,
        action_button_text: str = "Take Action",
        expiry_date: Optional[datetime] = None,
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
    ) -> dict:
        """Send an action initiation email with a button/link"""
        
        context = {
            "message": message,
            "action_url": action_url,
            "action_button_text": action_button_text,
            "expiry_date": expiry_date.strftime("%B %d, %Y at %I:%M %p") if expiry_date else None,
            "app_name": settings.APP_NAME,
            "current_year": datetime.now().year,
        }
        
        html_body, text_body = self._render_template("action", context)
        
        return await self.provider.send_email(
            subject=subject,
            recipient=recipient,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
            bcc=bcc,
        )


# Singleton instance
email_service = EmailService()
