"""
Email API Endpoints
Handles email sending for notices, alerts, and actions
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks, status
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import List, Optional, Dict, Any
import logging

from app.services import email_service, email_validator, email_template_service
from app.tasks import (
    send_legal_alert_email,
    send_notice_email,
    send_custom_email,
    validate_email_config,
    batch_send_alerts
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/email", tags=["Email"])


# ==================== Schema Models ====================

class EmailConfigSchema(BaseModel):
    """Email configuration validation request"""
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_from_email: Optional[str] = None


class SendEmailSchema(BaseModel):
    """Basic email sending schema"""
    to_emails: List[EmailStr]
    subject: str = Field(..., min_length=1, max_length=200)
    html_content: str = Field(..., min_length=1)
    text_content: Optional[str] = None
    cc_emails: Optional[List[EmailStr]] = None
    bcc_emails: Optional[List[EmailStr]] = None

    @field_validator('to_emails')
    @classmethod
    def validate_recipients(cls, v):
        if len(v) == 0:
            raise ValueError("At least one recipient is required")
        if len(v) > 100:
            raise ValueError("Maximum 100 recipients allowed")
        return v


class SendLegalAlertSchema(BaseModel):
    """Legal alert email schema"""
    to_emails: List[EmailStr]
    alert_type: str = Field(..., min_length=1, max_length=100)
    location: str = Field(..., min_length=1, max_length=255)
    recipient_name: str = Field(default="Dear Recipient", max_length=100)
    details: Optional[Dict[str, Any]] = None
    action_required: Optional[str] = None
    cc_emails: Optional[List[EmailStr]] = None
    bcc_emails: Optional[List[EmailStr]] = None
    use_celery: bool = Field(default=True, description="Use Celery for async sending")

    @field_validator('to_emails')
    @classmethod
    def validate_recipients(cls, v):
        if len(v) == 0:
            raise ValueError("At least one recipient is required")
        return v


class SendNoticeSchema(BaseModel):
    """Notice email schema"""
    to_emails: List[EmailStr]
    notice_type: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1)
    recipient_name: str = Field(default="Dear Recipient", max_length=100)
    priority: str = Field(default="normal", pattern="^(critical|high|normal|low)$")
    cc_emails: Optional[List[EmailStr]] = None
    use_celery: bool = Field(default=True, description="Use Celery for async sending")

    @field_validator('to_emails')
    @classmethod
    def validate_recipients(cls, v):
        if len(v) == 0:
            raise ValueError("At least one recipient is required")
        return v


class EmailValidationSchema(BaseModel):
    """Email validation request"""
    emails: List[str]


class BatchAlertSchema(BaseModel):
    """Batch alert sending schema"""
    alerts: List[SendLegalAlertSchema] = Field(..., max_items=100)


# ==================== Health & Config Endpoints ====================

@router.get("/health", response_model=Dict[str, Any])
async def email_health_check():
    """Check email service health"""
    try:
        config_status = await email_service.validate_email_config()
        return {
            "status": "healthy",
            "email_service": config_status
        }
    except Exception as e:
        logger.error(f"Email health check failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Email service unavailable: {str(e)}"
        )


@router.post("/validate-config", response_model=Dict[str, Any])
async def validate_email_configuration():
    """Validate email configuration"""
    try:
        result = await email_service.validate_email_config()
        return result
    except Exception as e:
        logger.error(f"Email config validation failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email configuration validation failed: {str(e)}"
        )


# ==================== Email Validation Endpoints ====================

@router.post("/validate-emails", response_model=Dict[str, Any])
async def validate_emails(schema: EmailValidationSchema):
    """Validate email addresses"""
    try:
        result = email_validator.validate_email_list(schema.emails)
        return {
            "status": "success",
            "validation_result": result
        }
    except Exception as e:
        logger.error(f"Email validation failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email validation failed: {str(e)}"
        )


# ==================== Email Sending Endpoints ====================

@router.post("/send-legal-alert", response_model=Dict[str, Any])
async def send_legal_alert(schema: SendLegalAlertSchema, background_tasks: BackgroundTasks):
    """
    Send legal alert email

    This endpoint sends a formal legal alert notification to specified recipients.
    Can be sent synchronously or asynchronously via Celery.
    """
    try:
        # Validate recipients
        all_valid, valid_emails, invalid_emails = email_validator.validate_recipient_list(
            schema.to_emails
        )

        if not all_valid:
            logger.warning(f"Some invalid emails in list: {invalid_emails}")
            # Continue with valid emails only
            if not valid_emails:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"No valid email addresses provided. Invalid: {invalid_emails}"
                )

        logger.info(f"Sending legal alert to {len(valid_emails)} recipients")

        if schema.use_celery:
            # Send asynchronously via Celery
            task = send_legal_alert_email.delay(
                to_emails=valid_emails,
                alert_type=schema.alert_type,
                location=schema.location,
                recipient_name=schema.recipient_name,
                details=schema.details,
                action_required=schema.action_required,
                cc_emails=schema.cc_emails,
                bcc_emails=schema.bcc_emails
            )

            return {
                "status": "queued",
                "message": "Legal alert email queued for sending",
                "task_id": task.id,
                "recipients": valid_emails,
                "invalid_emails": invalid_emails if invalid_emails else None
            }
        else:
            # Send synchronously
            html_content, text_content = email_template_service.render_legal_alert(
                recipient_name=schema.recipient_name,
                alert_type=schema.alert_type,
                location=schema.location,
                details=schema.details or {},
                action_required=schema.action_required
            )

            result = await email_service.send_email(
                to_emails=valid_emails,
                subject=f"AEGIS-X Legal Alert: {schema.alert_type}",
                html_content=html_content,
                text_content=text_content,
                cc_emails=schema.cc_emails,
                bcc_emails=schema.bcc_emails
            )

            return {
                **result,
                "invalid_emails": invalid_emails if invalid_emails else None
            }

    except Exception as e:
        logger.error(f"Send legal alert failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to send legal alert: {str(e)}"
        )


@router.post("/send-notice", response_model=Dict[str, Any])
async def send_notice(schema: SendNoticeSchema):
    """
    Send notice email

    This endpoint sends a notice notification with priority levels.
    Can be sent synchronously or asynchronously via Celery.
    """
    try:
        # Validate recipients
        all_valid, valid_emails, invalid_emails = email_validator.validate_recipient_list(
            schema.to_emails
        )

        if not all_valid:
            logger.warning(f"Some invalid emails in list: {invalid_emails}")
            if not valid_emails:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"No valid email addresses provided"
                )

        logger.info(f"Sending notice to {len(valid_emails)} recipients")

        if schema.use_celery:
            # Send asynchronously via Celery
            task = send_notice_email.delay(
                to_emails=valid_emails,
                notice_type=schema.notice_type,
                title=schema.title,
                message=schema.message,
                recipient_name=schema.recipient_name,
                priority=schema.priority,
                cc_emails=schema.cc_emails
            )

            return {
                "status": "queued",
                "message": "Notice email queued for sending",
                "task_id": task.id,
                "recipients": valid_emails
            }
        else:
            # Send synchronously
            html_content, text_content = email_template_service.render_notice(
                recipient_name=schema.recipient_name,
                notice_type=schema.notice_type,
                title=schema.title,
                message=schema.message,
                priority=schema.priority
            )

            result = await email_service.send_email(
                to_emails=valid_emails,
                subject=f"AEGIS-X {schema.notice_type}: {schema.title}",
                html_content=html_content,
                text_content=text_content,
                cc_emails=schema.cc_emails
            )

            return result

    except Exception as e:
        logger.error(f"Send notice failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to send notice: {str(e)}"
        )


@router.post("/send-custom", response_model=Dict[str, Any])
async def send_custom_email(schema: SendEmailSchema):
    """
    Send custom email

    This endpoint allows sending custom formatted emails.
    """
    try:
        # Validate recipients
        all_valid, valid_emails, invalid_emails = email_validator.validate_recipient_list(
            schema.to_emails
        )

        if not valid_emails:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid email addresses provided"
            )

        logger.info(f"Sending custom email to {len(valid_emails)} recipients")

        # Send via Celery
        task = send_custom_email.delay(
            to_emails=valid_emails,
            subject=schema.subject,
            html_content=schema.html_content,
            text_content=schema.text_content,
            cc_emails=schema.cc_emails,
            bcc_emails=schema.bcc_emails
        )

        return {
            "status": "queued",
            "message": "Custom email queued for sending",
            "task_id": task.id,
            "recipients": valid_emails
        }

    except Exception as e:
        logger.error(f"Send custom email failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to send custom email: {str(e)}"
        )


@router.post("/send-batch", response_model=Dict[str, Any])
async def send_batch_alerts(schema: BatchAlertSchema):
    """
    Send multiple alerts in batch

    This endpoint allows sending multiple legal alerts at once.
    Uses Celery for efficient batch processing.
    """
    try:
        if len(schema.alerts) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one alert is required"
            )

        logger.info(f"Queuing batch send for {len(schema.alerts)} alerts")

        # Convert to list of dicts for Celery
        alerts_data = [alert.model_dump() for alert in schema.alerts]

        # Send via Celery
        task = batch_send_alerts.delay(alerts_data)

        return {
            "status": "queued",
            "message": f"Batch alert sending queued for {len(schema.alerts)} alerts",
            "task_id": task.id,
            "alert_count": len(schema.alerts)
        }

    except Exception as e:
        logger.error(f"Batch alert send failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to queue batch alerts: {str(e)}"
        )


# ==================== Task Status Endpoints ====================

@router.get("/task-status/{task_id}", response_model=Dict[str, Any])
async def get_task_status(task_id: str):
    """
    Check status of email sending task
    """
    try:
        from app.tasks import celery_app

        task = celery_app.AsyncResult(task_id)

        return {
            "task_id": task_id,
            "status": task.status,
            "result": task.result if task.status == "SUCCESS" else None,
            "error": str(task.info) if task.status == "FAILURE" else None
        }

    except Exception as e:
        logger.error(f"Get task status failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get task status: {str(e)}"
        )
