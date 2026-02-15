"""
Celery Tasks for AEGIS-X
Handles async operations including email sending
"""

from celery import Celery, Task
from app.config import settings
import logging
import asyncio
from typing import List, Optional, Dict, Any

logger = logging.getLogger(__name__)

# Initialize Celery app
celery_app = Celery(
    "aegis_x",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

# Configure Celery
celery_app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30 minutes hard limit
    task_soft_time_limit=25 * 60,  # 25 minutes soft limit
    worker_prefetch_multiplier=1,
    task_acks_late=True
)


class ContextTask(Task):
    """Make celery tasks work with async FastAPI"""
    autoretry_for = (Exception,)
    retry_kwargs = {'max_retries': 3}
    retry_backoff = True


celery_app.Task = ContextTask


@celery_app.task(name="send_legal_alert_email", bind=True, max_retries=3)
def send_legal_alert_email(
    self,
    to_emails: List[str],
    alert_type: str,
    location: str,
    recipient_name: str = "Recipient",
    details: Optional[Dict[str, Any]] = None,
    action_required: Optional[str] = None,
    cc_emails: Optional[List[str]] = None,
    bcc_emails: Optional[List[str]] = None
) -> Dict[str, Any]:
    """
    Send legal alert email via Celery task
    """
    try:
        from app.services import email_service, email_template_service

        logger.info(f"Starting legal alert email task for {to_emails}")

        # Render template
        html_content, text_content = email_template_service.render_legal_alert(
            recipient_name=recipient_name,
            alert_type=alert_type,
            location=location,
            details=details or {},
            action_required=action_required
        )

        # Send email synchronously (Celery handles async)
        result = email_service._send_email_sync(
            to_emails=to_emails,
            subject=f"AEGIS-X Legal Alert: {alert_type}",
            html_content=html_content,
            text_content=text_content,
            cc_emails=cc_emails,
            bcc_emails=bcc_emails
        )

        logger.info(f"Legal alert email task completed: {result['status']}")
        return result

    except Exception as exc:
        logger.error(f"Legal alert email task failed: {str(exc)}")
        # Retry with exponential backoff
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(name="send_notice_email", bind=True, max_retries=3)
def send_notice_email(
    self,
    to_emails: List[str],
    notice_type: str,
    title: str,
    message: str,
    recipient_name: str = "Recipient",
    priority: str = "normal",
    cc_emails: Optional[List[str]] = None
) -> Dict[str, Any]:
    """
    Send notice email via Celery task
    """
    try:
        from app.services import email_service, email_template_service

        logger.info(f"Starting notice email task for {to_emails}")

        # Render template
        html_content, text_content = email_template_service.render_notice(
            recipient_name=recipient_name,
            notice_type=notice_type,
            title=title,
            message=message,
            priority=priority
        )

        # Send email
        result = email_service._send_email_sync(
            to_emails=to_emails,
            subject=f"AEGIS-X {notice_type}: {title}",
            html_content=html_content,
            text_content=text_content,
            cc_emails=cc_emails
        )

        logger.info(f"Notice email task completed: {result['status']}")
        return result

    except Exception as exc:
        logger.error(f"Notice email task failed: {str(exc)}")
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(name="send_custom_email", bind=True, max_retries=3)
def send_custom_email(
    self,
    to_emails: List[str],
    subject: str,
    html_content: str,
    text_content: Optional[str] = None,
    cc_emails: Optional[List[str]] = None,
    bcc_emails: Optional[List[str]] = None
) -> Dict[str, Any]:
    """
    Send custom email via Celery task
    """
    try:
        from app.services import email_service

        logger.info(f"Starting custom email task for {to_emails}")

        result = email_service._send_email_sync(
            to_emails=to_emails,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
            cc_emails=cc_emails,
            bcc_emails=bcc_emails
        )

        logger.info(f"Custom email task completed: {result['status']}")
        return result

    except Exception as exc:
        logger.error(f"Custom email task failed: {str(exc)}")
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(name="validate_email_config")
def validate_email_config() -> Dict[str, Any]:
    """
    Validate email configuration
    """
    try:
        from app.services import email_service

        logger.info("Starting email config validation task")

        # Run validation in loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        result = loop.run_until_complete(email_service.validate_email_config())
        loop.close()

        logger.info(f"Email config validation completed: {result['status']}")
        return result

    except Exception as exc:
        logger.error(f"Email config validation failed: {str(exc)}")
        return {
            "status": "error",
            "error": str(exc)
        }


@celery_app.task(name="batch_send_alerts")
def batch_send_alerts(alerts: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Send multiple alerts in batch
    """
    try:
        from app.services import email_service, email_template_service

        logger.info(f"Starting batch alert sending for {len(alerts)} alerts")

        results = []
        for alert in alerts:
            try:
                html_content, text_content = email_template_service.render_legal_alert(
                    recipient_name=alert.get("recipient_name", "Recipient"),
                    alert_type=alert.get("alert_type"),
                    location=alert.get("location"),
                    details=alert.get("details", {}),
                    action_required=alert.get("action_required")
                )

                result = email_service._send_email_sync(
                    to_emails=alert.get("to_emails", []),
                    subject=f"AEGIS-X Alert: {alert.get('alert_type')}",
                    html_content=html_content,
                    text_content=text_content
                )
                results.append(result)

            except Exception as e:
                logger.error(f"Error sending individual alert: {str(e)}")
                results.append({"status": "error", "error": str(e)})

        return {
            "status": "completed",
            "total_alerts": len(alerts),
            "results": results
        }

    except Exception as exc:
        logger.error(f"Batch alert sending failed: {str(exc)}")
        return {
            "status": "error",
            "error": str(exc)
        }
