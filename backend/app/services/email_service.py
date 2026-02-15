"""
Email Service for AEGIS-X System
Handles automated email notifications, legal alerts, and notices
"""

import smtplib
import asyncio
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr
from typing import List, Optional, Dict, Any
from datetime import datetime
from jinja2 import Template

from app.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """Service for sending emails via Gmail SMTP"""

    def __init__(self):
        self.smtp_server = settings.SMTP_SERVER
        self.smtp_port = settings.SMTP_PORT
        self.username = settings.SMTP_USERNAME
        self.password = settings.SMTP_PASSWORD
        self.from_email = settings.SMTP_FROM_EMAIL
        self.from_name = settings.SMTP_FROM_NAME
        self.verify_ssl = settings.EMAIL_VERIFY_SSL
        self.retry_count = settings.EMAIL_RETRY_COUNT
        self.retry_delay = settings.EMAIL_RETRY_DELAY

    async def validate_email_config(self) -> Dict[str, Any]:
        """
        Validate email configuration
        Returns config status and any errors
        """
        errors = []
        warnings = []

        if not settings.EMAIL_ENABLED:
            return {
                "status": "disabled",
                "message": "Email functionality is disabled in configuration"
            }

        if not self.username:
            errors.append("SMTP_USERNAME not configured")
        if not self.password:
            errors.append("SMTP_PASSWORD not configured")
        if not self.from_email:
            errors.append("SMTP_FROM_EMAIL not configured")

        if errors:
            logger.error(f"Email configuration errors: {errors}")
            return {
                "status": "error",
                "errors": errors,
                "valid": False
            }

        try:
            # Test SMTP connection
            test_result = await self._test_connection()
            if test_result["success"]:
                return {
                    "status": "valid",
                    "message": "Email configuration is valid",
                    "valid": True,
                    "server": self.smtp_server,
                    "port": self.smtp_port,
                    "from_email": self.from_email
                }
            else:
                errors.append(f"SMTP connection test failed: {test_result.get('error')}")
                return {
                    "status": "error",
                    "errors": errors,
                    "valid": False
                }
        except Exception as e:
            logger.error(f"Email config validation failed: {str(e)}")
            return {
                "status": "error",
                "errors": [str(e)],
                "valid": False
            }

    async def _test_connection(self) -> Dict[str, Any]:
        """Test SMTP connection"""
        try:
            def _connect():
                server = smtplib.SMTP(self.smtp_server, self.smtp_port, timeout=10)
                server.starttls()
                server.login(self.username, self.password)
                server.quit()
                return True

            # Run in executor to avoid blocking
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(None, _connect)
            return {"success": result}
        except Exception as e:
            logger.error(f"SMTP connection test failed: {str(e)}")
            return {"success": False, "error": str(e)}

    async def send_email(
        self,
        to_emails: List[str],
        subject: str,
        html_content: str,
        text_content: Optional[str] = None,
        cc_emails: Optional[List[str]] = None,
        bcc_emails: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        Send email asynchronously

        Args:
            to_emails: List of recipient email addresses
            subject: Email subject
            html_content: HTML email body
            text_content: Plain text email body (optional)
            cc_emails: CC recipients (optional)
            bcc_emails: BCC recipients (optional)

        Returns:
            Dict with send status and details
        """
        if not settings.EMAIL_ENABLED:
            return {
                "status": "disabled",
                "message": "Email functionality is disabled"
            }

        try:
            # Validate recipients
            if not to_emails or len(to_emails) == 0:
                raise ValueError("At least one recipient email is required")

            # Run email sending in executor
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(
                None,
                self._send_email_sync,
                to_emails,
                subject,
                html_content,
                text_content,
                cc_emails,
                bcc_emails
            )
            return result
        except Exception as e:
            logger.error(f"Email sending failed: {str(e)}")
            return {
                "status": "error",
                "message": f"Email sending failed: {str(e)}",
                "success": False
            }

    def _send_email_sync(
        self,
        to_emails: List[str],
        subject: str,
        html_content: str,
        text_content: Optional[str] = None,
        cc_emails: Optional[List[str]] = None,
        bcc_emails: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """Synchronous email sending (runs in executor)"""
        attempt = 0
        last_error = None

        while attempt < self.retry_count:
            try:
                # Create message
                msg = MIMEMultipart("alternative")
                msg["Subject"] = subject
                msg["From"] = formataddr((self.from_name, self.from_email))
                msg["To"] = ", ".join(to_emails)

                if cc_emails:
                    msg["Cc"] = ", ".join(cc_emails)

                # Add text and HTML parts
                if text_content:
                    msg.attach(MIMEText(text_content, "plain"))
                msg.attach(MIMEText(html_content, "html"))

                # Prepare recipient list
                recipients = to_emails.copy()
                if cc_emails:
                    recipients.extend(cc_emails)
                if bcc_emails:
                    recipients.extend(bcc_emails)

                # Send email
                server = smtplib.SMTP(self.smtp_server, self.smtp_port, timeout=10)
                server.starttls()
                server.login(self.username, self.password)
                server.sendmail(self.from_email, recipients, msg.as_string())
                server.quit()

                logger.info(f"Email sent successfully to {to_emails}")
                return {
                    "status": "success",
                    "message": f"Email sent to {len(to_emails)} recipient(s)",
                    "recipients": to_emails,
                    "timestamp": datetime.utcnow().isoformat(),
                    "success": True
                }

            except Exception as e:
                last_error = str(e)
                attempt += 1
                logger.warning(f"Email send attempt {attempt} failed: {last_error}")

                if attempt < self.retry_count:
                    asyncio.sleep(self.retry_delay)

        return {
            "status": "error",
            "message": f"Failed to send email after {self.retry_count} attempts",
            "last_error": last_error,
            "attempts": self.retry_count,
            "success": False
        }


class EmailTemplateService:
    """Service for rendering email templates"""

    @staticmethod
    def render_legal_alert(
        recipient_name: str,
        alert_type: str,
        location: str,
        details: Dict[str, Any],
        action_required: Optional[str] = None
    ) -> tuple[str, str]:
        """
        Render legal alert email template
        Returns (html_content, text_content)
        """
        timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

        html_template = Template("""
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px; }
        .header { background-color: #d32f2f; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .alert-box { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; }
        .details { background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0; }
        .action { background-color: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; font-size: 12px; color: #999; padding: 20px; border-top: 1px solid #ddd; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background-color: #f5f5f5; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>AEGIS-X Legal Alert</h1>
            <p>Automated Geospatial Intelligence & Enforcement System</p>
        </div>

        <div class="content">
            <p>Dear {{ recipient_name }},</p>

            <p>This is an automated notification from the AEGIS-X system regarding a <strong>{{ alert_type }}</strong> alert.</p>

            <div class="alert-box">
                <strong>⚠️ Alert Type:</strong> {{ alert_type }}<br>
                <strong>📍 Location:</strong> {{ location }}<br>
                <strong>🕐 Timestamp:</strong> {{ timestamp }}
            </div>

            <div class="details">
                <h3>Alert Details:</h3>
                <table>
                    {% for key, value in details.items() %}
                    <tr>
                        <th>{{ key }}</th>
                        <td>{{ value }}</td>
                    </tr>
                    {% endfor %}
                </table>
            </div>

            {% if action_required %}
            <div class="action">
                <h3>✅ Action Required:</h3>
                <p>{{ action_required }}</p>
            </div>
            {% endif %}

            <p><strong>Important:</strong> This is an automated message. Please do not reply to this email. For assistance, contact the AEGIS-X support team.</p>
        </div>

        <div class="footer">
            <p>© 2026 AEGIS-X System. All rights reserved.</p>
            <p>This email contains confidential information. If you are not the intended recipient, please delete this email.</p>
        </div>
    </div>
</body>
</html>
        """)

        text_template = Template("""
AEGIS-X Legal Alert - Automated Notification

Dear {{ recipient_name }},

This is an automated notification from the AEGIS-X system regarding a {{ alert_type }} alert.

Alert Details:
- Alert Type: {{ alert_type }}
- Location: {{ location }}
- Timestamp: {{ timestamp }}

{% for key, value in details.items() %}
{{ key }}: {{ value }}
{% endfor %}

{% if action_required %}
Action Required:
{{ action_required }}
{% endif %}

Important: This is an automated message. Please do not reply to this email.
For assistance, contact the AEGIS-X support team.

© 2026 AEGIS-X System. All rights reserved.
        """)

        html_content = html_template.render(
            recipient_name=recipient_name,
            alert_type=alert_type,
            location=location,
            details=details,
            action_required=action_required,
            timestamp=timestamp
        )

        text_content = text_template.render(
            recipient_name=recipient_name,
            alert_type=alert_type,
            location=location,
            details=details,
            action_required=action_required,
            timestamp=timestamp
        )

        return html_content, text_content

    @staticmethod
    def render_notice(
        recipient_name: str,
        notice_type: str,
        title: str,
        message: str,
        priority: str = "normal"
    ) -> tuple[str, str]:
        """
        Render notice email template
        Returns (html_content, text_content)
        """
        priority_colors = {
            "critical": "#d32f2f",
            "high": "#f57c00",
            "normal": "#1976d2",
            "low": "#388e3c"
        }

        priority_color = priority_colors.get(priority, "#1976d2")
        timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

        html_template = Template("""
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px; }
        .header { background-color: {{ priority_color }}; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .priority-badge { display: inline-block; background-color: {{ priority_color }}; color: white; padding: 5px 10px; border-radius: 3px; font-weight: bold; }
        .message { background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0; }
        .footer { text-align: center; font-size: 12px; color: #999; padding: 20px; border-top: 1px solid #ddd; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{ notice_type }} Notice</h1>
            <p>AEGIS-X Notification System</p>
        </div>

        <div class="content">
            <p>Dear {{ recipient_name }},</p>

            <p>
                You have received a new notice: <span class="priority-badge">{{ priority.upper() }}</span>
            </p>

            <h2>{{ title }}</h2>

            <div class="message">
                {{ message }}
            </div>

            <p><strong>Notice Type:</strong> {{ notice_type }}</p>
            <p><strong>Sent:</strong> {{ timestamp }}</p>
        </div>

        <div class="footer">
            <p>© 2026 AEGIS-X System. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
        """)

        text_template = Template("""
{{ notice_type }} Notice - AEGIS-X Notification

Dear {{ recipient_name }},

You have received a {{ priority }} priority notice:

{{ title }}

{{ message }}

Notice Type: {{ notice_type }}
Priority: {{ priority }}
Sent: {{ timestamp }}

© 2026 AEGIS-X System. All rights reserved.
        """)

        html_content = html_template.render(
            recipient_name=recipient_name,
            notice_type=notice_type,
            title=title,
            message=message,
            priority=priority,
            timestamp=timestamp,
            priority_color=priority_color
        )

        text_content = text_template.render(
            recipient_name=recipient_name,
            notice_type=notice_type,
            title=title,
            message=message,
            priority=priority,
            timestamp=timestamp
        )

        return html_content, text_content


# Global instances
email_service = EmailService()
email_template_service = EmailTemplateService()
