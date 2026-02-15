from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from typing import Dict
import logging

from app.schemas.email_schemas import (
    AlertEmailRequest,
    PaymentLinkEmailRequest,
    NoticeEmailRequest,
    ActionEmailRequest,
    EmailResponse,
)
from app.services.email_service import email_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/email", tags=["Email"])


async def send_email_background(email_type: str, **kwargs):
    """Background task wrapper for sending emails"""
    try:
        if email_type == "alert":
            result = await email_service.send_alert_email(**kwargs)
        elif email_type == "payment_link":
            result = await email_service.send_payment_link_email(**kwargs)
        elif email_type == "notice":
            result = await email_service.send_notice_email(**kwargs)
        elif email_type == "action":
            result = await email_service.send_action_email(**kwargs)
        else:
            logger.error(f"Unknown email type: {email_type}")
            return
        
        if result.get("success"):
            logger.info(f"Successfully sent {email_type} email in background")
        else:
            logger.error(f"Failed to send {email_type} email: {result.get('error')}")
            
    except Exception as e:
        logger.error(f"Error in background email task: {str(e)}")


@router.post("/send-alert", response_model=EmailResponse, status_code=status.HTTP_202_ACCEPTED)
async def send_alert(
    request: AlertEmailRequest,
    background_tasks: BackgroundTasks
) -> EmailResponse:
    """
    Send an alert email.
    
    **Example Request:**
    ```json
    {
        "recipient": "user@example.com",
        "subject": "System Maintenance Alert",
        "message": "Our system will undergo scheduled maintenance on Sunday from 2 AM to 6 AM EST.",
        "priority": "high",
        "cc": ["admin@example.com"],
        "bcc": null
    }
    ```
    """
    try:
        background_tasks.add_task(
            send_email_background,
            email_type="alert",
            recipient=request.recipient,
            subject=request.subject,
            message=request.message,
            priority=request.priority,
            cc=request.cc,
            bcc=request.bcc,
        )
        
        return EmailResponse(
            success=True,
            message="Alert email queued for sending",
            email_id=None
        )
        
    except Exception as e:
        logger.error(f"Error queuing alert email: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to queue email: {str(e)}"
        )


@router.post("/send-payment-link", response_model=EmailResponse, status_code=status.HTTP_202_ACCEPTED)
async def send_payment_link(
    request: PaymentLinkEmailRequest,
    background_tasks: BackgroundTasks
) -> EmailResponse:
    """
    Send a payment link email.
    
    **Example Request:**
    ```json
    {
        "recipient": "customer@example.com",
        "payment_url": "https://pay.example.com/invoice/12345",
        "amount": 299.99,
        "currency": "USD",
        "due_date": "2026-03-15T23:59:59",
        "invoice_number": "INV-2026-001",
        "customer_name": "John Doe",
        "cc": null,
        "bcc": ["accounting@example.com"]
    }
    ```
    """
    try:
        background_tasks.add_task(
            send_email_background,
            email_type="payment_link",
            recipient=request.recipient,
            payment_url=request.payment_url,
            amount=request.amount,
            currency=request.currency,
            due_date=request.due_date,
            invoice_number=request.invoice_number,
            customer_name=request.customer_name,
            cc=request.cc,
            bcc=request.bcc,
        )
        
        return EmailResponse(
            success=True,
            message="Payment link email queued for sending",
            email_id=None
        )
        
    except Exception as e:
        logger.error(f"Error queuing payment link email: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to queue email: {str(e)}"
        )


@router.post("/send-notice", response_model=EmailResponse, status_code=status.HTTP_202_ACCEPTED)
async def send_notice(
    request: NoticeEmailRequest,
    background_tasks: BackgroundTasks
) -> EmailResponse:
    """
    Send a formal notice email.
    
    **Example Request:**
    ```json
    {
        "recipient": "user@example.com",
        "subject": "Privacy Policy Update",
        "notice_title": "Updated Privacy Policy",
        "notice_body": "We are writing to inform you of important updates to our Privacy Policy. These changes will take effect on March 1, 2026. Please review the updated policy on our website.",
        "effective_date": "2026-03-01T00:00:00",
        "reference_number": "NOTICE-2026-PP-001",
        "cc": null,
        "bcc": null
    }
    ```
    """
    try:
        background_tasks.add_task(
            send_email_background,
            email_type="notice",
            recipient=request.recipient,
            subject=request.subject,
            notice_title=request.notice_title,
            notice_body=request.notice_body,
            effective_date=request.effective_date,
            reference_number=request.reference_number,
            cc=request.cc,
            bcc=request.bcc,
        )
        
        return EmailResponse(
            success=True,
            message="Notice email queued for sending",
            email_id=None
        )
        
    except Exception as e:
        logger.error(f"Error queuing notice email: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to queue email: {str(e)}"
        )


@router.post("/send-action", response_model=EmailResponse, status_code=status.HTTP_202_ACCEPTED)
async def send_action(
    request: ActionEmailRequest,
    background_tasks: BackgroundTasks
) -> EmailResponse:
    """
    Send an action initiation email with a button/link.
    
    **Example Request:**
    ```json
    {
        "recipient": "user@example.com",
        "subject": "Verify Your Email Address",
        "message": "Thank you for signing up! Please verify your email address by clicking the button below to activate your account.",
        "action_url": "https://example.com/verify?token=abc123xyz",
        "action_button_text": "Verify Email",
        "expiry_date": "2026-02-21T23:59:59",
        "cc": null,
        "bcc": null
    }
    ```
    """
    try:
        background_tasks.add_task(
            send_email_background,
            email_type="action",
            recipient=request.recipient,
            subject=request.subject,
            message=request.message,
            action_url=request.action_url,
            action_button_text=request.action_button_text,
            expiry_date=request.expiry_date,
            cc=request.cc,
            bcc=request.bcc,
        )
        
        return EmailResponse(
            success=True,
            message="Action email queued for sending",
            email_id=None
        )
        
    except Exception as e:
        logger.error(f"Error queuing action email: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to queue email: {str(e)}"
        )


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check() -> Dict[str, str]:
    """
    Check email service health and SMTP connection.
    """
    try:
        is_connected = await email_service.provider.verify_connection()
        
        if is_connected:
            return {
                "status": "healthy",
                "message": "Email service is operational"
            }
        else:
            return {
                "status": "degraded",
                "message": "Email service connection issues"
            }
            
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Email service unavailable: {str(e)}"
        )
