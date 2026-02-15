from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime


class EmailBase(BaseModel):
    """Base email schema"""
    recipient: EmailStr
    cc: Optional[List[EmailStr]] = None
    bcc: Optional[List[EmailStr]] = None


class AlertEmailRequest(EmailBase):
    """Schema for alert email"""
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1)
    priority: Optional[str] = Field(default="normal", pattern="^(low|normal|high|urgent)$")


class PaymentLinkEmailRequest(EmailBase):
    """Schema for payment link email"""
    payment_url: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    currency: str = Field(default="USD", max_length=3)
    due_date: datetime
    invoice_number: Optional[str] = None
    customer_name: Optional[str] = None


class NoticeEmailRequest(EmailBase):
    """Schema for formal notice email"""
    subject: str = Field(..., min_length=1, max_length=200)
    notice_title: str = Field(..., min_length=1)
    notice_body: str = Field(..., min_length=1)
    effective_date: Optional[datetime] = None
    reference_number: Optional[str] = None


class ActionEmailRequest(EmailBase):
    """Schema for action initiation email"""
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1)
    action_url: str = Field(..., min_length=1)
    action_button_text: str = Field(default="Take Action", max_length=50)
    expiry_date: Optional[datetime] = None


class EmailResponse(BaseModel):
    """Standard email response"""
    success: bool
    message: str
    email_id: Optional[str] = None
