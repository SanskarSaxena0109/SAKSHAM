"""
Services module for AEGIS-X
"""

from app.services.email_service import email_service, email_template_service
from app.services.email_validator import email_validator

__all__ = [
    "email_service",
    "email_template_service",
    "email_validator"
]
