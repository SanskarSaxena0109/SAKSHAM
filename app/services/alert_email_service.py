"""
Alert Email Service
Handles sending email notifications for alert events
"""

import logging
from typing import Optional, List
from datetime import datetime
from jinja2 import Environment, FileSystemLoader
from pathlib import Path

from app.services.email_provider import EmailProvider
from app.services.smtp_provider import SMTPEmailProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


class AlertEmailService:
    """Service for sending alert-related emails"""
    
    def __init__(self, provider: Optional[EmailProvider] = None):
        self.provider = provider or SMTPEmailProvider()
        
        # Set up Jinja2 template environment
        template_dir = Path(__file__).parent.parent / "templates" / "emails"
        self.jinja_env = Environment(
            loader=FileSystemLoader(str(template_dir)),
            autoescape=True
        )
    
    def _render_alert_template(self, context: dict) -> tuple[str, str]:
        """Render alert notification template"""
        try:
            html_template = self.jinja_env.get_template("alert_notification.html")
            html_content = html_template.render(**context)
            
            text_template = self.jinja_env.get_template("alert_notification.txt")
            text_content = text_template.render(**context)
            
            return html_content, text_content
        except Exception as e:
            logger.error(f"Template rendering failed: {str(e)}")
            raise
    
    async def send_alert_created_notification(
        self,
        alert_id: str,
        alert_title: str,
        alert_type: str,
        severity: str,
        description: str,
        raised_by: str,
        priority: int,
        financial_impact: Optional[float],
        parcel_id: str,
        parcel_khasra: Optional[str] = None,
        parcel_plot: Optional[str] = None,
        parcel_owner: Optional[str] = None,
        parcel_location: Optional[str] = None,
        recipient_emails: List[str] = None,
        action_url: Optional[str] = None,
        cc: Optional[List[str]] = None,
        bcc: Optional[List[str]] = None,
    ) -> dict:
        """Send email notification when a new alert is created"""
        
        context = {
            "notification_type": "New Alert Pending Approval",
            "alert_id": alert_id,
            "alert_title": alert_title,
            "alert_type": alert_type,
            "severity": severity,
            "description": description,
            "raised_by": raised_by,
            "raised_at": datetime.now().strftime("%B %d, %Y at %I:%M %p"),
            "priority": priority,
            "financial_impact": financial_impact,
            "parcel_id": parcel_id,
            "parcel_khasra": parcel_khasra,
            "parcel_plot": parcel_plot,
            "parcel_owner": parcel_owner,
            "parcel_location": parcel_location,
            "action_required": "Please review and approve/reject this alert in the AEGIS-X system.",
            "action_url": action_url or f"{settings.APP_BASE_URL}/alerts/{alert_id}",
            "show_approve_reject": True,
            "approve_url": f"{settings.APP_BASE_URL}/alerts/{alert_id}/approve",
            "reject_url": f"{settings.APP_BASE_URL}/alerts/{alert_id}/reject",
            "current_year": datetime.now().year,
            "app_name": settings.APP_NAME,
        }
        
        html_body, text_body = self._render_alert_template(context)
        
        subject = f"[AEGIS-X] New {severity.upper()} Alert: {alert_title}"
        
        # Use default admin email if no recipients specified
        if not recipient_emails:
            recipient_emails = [settings.DEFAULT_FROM_EMAIL]
        
        # Send to first recipient, others as CC
        primary_recipient = recipient_emails[0]
        cc_list = recipient_emails[1:] if len(recipient_emails) > 1 else []
        if cc:
            cc_list.extend(cc)
        
        return await self.provider.send_email(
            subject=subject,
            recipient=primary_recipient,
            html_body=html_body,
            text_body=text_body,
            cc=cc_list if cc_list else None,
            bcc=bcc,
        )
    
    async def send_alert_approved_notification(
        self,
        alert_id: str,
        alert_title: str,
        alert_type: str,
        severity: str,
        description: str,
        approved_by: str,
        officer_email: str,
        owner_email: Optional[str] = None,
        parcel_id: str = None,
        parcel_info: Optional[dict] = None,
        cc: Optional[List[str]] = None,
    ) -> dict:
        """Send email notification when an alert is approved"""
        
        context = {
            "notification_type": "Alert Approved",
            "alert_id": alert_id,
            "alert_title": alert_title,
            "alert_type": alert_type,
            "severity": severity,
            "description": description,
            "raised_by": approved_by,
            "raised_at": datetime.now().strftime("%B %d, %Y at %I:%M %p"),
            "priority": 50,
            "financial_impact": None,
            "parcel_id": parcel_id,
            "parcel_khasra": parcel_info.get("khasra_no") if parcel_info else None,
            "parcel_plot": parcel_info.get("plot_no") if parcel_info else None,
            "parcel_owner": parcel_info.get("owner") if parcel_info else None,
            "parcel_location": parcel_info.get("location") if parcel_info else None,
            "action_required": f"This alert has been approved by {approved_by}. Please proceed with necessary actions.",
            "action_url": f"{settings.APP_BASE_URL}/alerts/{alert_id}",
            "show_approve_reject": False,
            "current_year": datetime.now().year,
            "app_name": settings.APP_NAME,
        }
        
        html_body, text_body = self._render_alert_template(context)
        
        subject = f"[AEGIS-X] Alert Approved: {alert_title}"
        
        # Send to officer
        result_officer = await self.provider.send_email(
            subject=subject,
            recipient=officer_email,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
        )
        
        # Also send to owner if email provided
        if owner_email:
            context["action_required"] = "An alert has been raised for your parcel. Please review the details and take necessary action."
            html_body_owner, text_body_owner = self._render_alert_template(context)
            
            await self.provider.send_email(
                subject=subject,
                recipient=owner_email,
                html_body=html_body_owner,
                text_body=text_body_owner,
            )
        
        return result_officer
    
    async def send_alert_rejected_notification(
        self,
        alert_id: str,
        alert_title: str,
        alert_type: str,
        severity: str,
        description: str,
        rejected_by: str,
        rejection_reason: str,
        officer_email: str,
        parcel_id: str = None,
        cc: Optional[List[str]] = None,
    ) -> dict:
        """Send email notification when an alert is rejected"""
        
        context = {
            "notification_type": "Alert Rejected",
            "alert_id": alert_id,
            "alert_title": alert_title,
            "alert_type": alert_type,
            "severity": severity,
            "description": description,
            "raised_by": rejected_by,
            "raised_at": datetime.now().strftime("%B %d, %Y at %I:%M %p"),
            "priority": 50,
            "financial_impact": None,
            "parcel_id": parcel_id,
            "parcel_khasra": None,
            "parcel_plot": None,
            "parcel_owner": None,
            "parcel_location": None,
            "action_required": f"This alert has been rejected by {rejected_by}.\n\nReason: {rejection_reason}",
            "action_url": f"{settings.APP_BASE_URL}/alerts/{alert_id}",
            "show_approve_reject": False,
            "current_year": datetime.now().year,
            "app_name": settings.APP_NAME,
        }
        
        html_body, text_body = self._render_alert_template(context)
        
        subject = f"[AEGIS-X] Alert Rejected: {alert_title}"
        
        return await self.provider.send_email(
            subject=subject,
            recipient=officer_email,
            html_body=html_body,
            text_body=text_body,
            cc=cc,
        )


# Singleton instance
alert_email_service = AlertEmailService()
