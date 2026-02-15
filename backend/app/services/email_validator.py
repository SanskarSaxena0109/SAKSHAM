"""
Email Validation Utilities
"""

import re
from typing import List, Tuple, Dict, Any
from email_validator import validate_email, EmailNotValidError
import logging

logger = logging.getLogger(__name__)


class EmailValidator:
    """Validator for email addresses and email configurations"""

    # Email regex pattern
    EMAIL_REGEX = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'

    @staticmethod
    def validate_single_email(email: str) -> Tuple[bool, str]:
        """
        Validate a single email address
        Returns (is_valid, message)
        """
        try:
            # Validate email format
            if not email or len(email) == 0:
                return False, "Email address cannot be empty"

            if len(email) > 254:
                return False, "Email address is too long (max 254 characters)"

            # Use email_validator library for comprehensive validation
            valid = validate_email(email)
            return True, f"Valid email: {valid.email}"

        except EmailNotValidError as e:
            return False, f"Invalid email format: {str(e)}"
        except Exception as e:
            logger.error(f"Email validation error: {str(e)}")
            return False, f"Error validating email: {str(e)}"

    @staticmethod
    def validate_email_list(emails: List[str]) -> Dict[str, Any]:
        """
        Validate a list of email addresses
        Returns dict with results
        """
        valid_emails = []
        invalid_emails = {}
        results = {
            "total": len(emails),
            "valid_count": 0,
            "invalid_count": 0,
            "valid_emails": valid_emails,
            "invalid_emails": invalid_emails
        }

        for email in emails:
            is_valid, message = EmailValidator.validate_single_email(email)
            if is_valid:
                valid_emails.append(email)
                results["valid_count"] += 1
            else:
                invalid_emails[email] = message
                results["invalid_count"] += 1

        results["all_valid"] = results["invalid_count"] == 0
        return results

    @staticmethod
    def validate_gmail_config(
        smtp_username: str,
        smtp_password: str,
        smtp_from_email: str
    ) -> Dict[str, Any]:
        """
        Validate Gmail configuration
        """
        errors = []

        # Validate From email
        is_valid, msg = EmailValidator.validate_single_email(smtp_from_email)
        if not is_valid:
            errors.append(f"Invalid From email: {msg}")

        # Check if it's a Gmail address
        if not smtp_from_email.endswith("@gmail.com"):
            errors.append("From email must be a Gmail address (@gmail.com)")

        # Validate SMTP username (should match From email)
        if smtp_username != smtp_from_email:
            errors.append("SMTP username should match the From email address")

        # Validate password length
        if not smtp_password or len(smtp_password) < 8:
            errors.append("SMTP password appears invalid (app password should be ~16 characters)")

        if errors:
            return {
                "valid": False,
                "errors": errors
            }

        return {
            "valid": True,
            "message": "Gmail configuration is valid"
        }

    @staticmethod
    def is_valid_email_format(email: str) -> bool:
        """Simple email format check using regex"""
        return bool(re.match(EmailValidator.EMAIL_REGEX, email.strip()))

    @staticmethod
    def sanitize_email(email: str) -> str:
        """Sanitize email address"""
        return email.lower().strip()

    @staticmethod
    def validate_recipient_list(recipients: List[str]) -> Tuple[bool, List[str], List[str]]:
        """
        Validate recipient list and return valid/invalid emails
        Returns (all_valid, valid_list, invalid_list)
        """
        valid_list = []
        invalid_list = []

        if not recipients or len(recipients) == 0:
            return False, [], recipients

        for recipient in recipients:
            is_valid, _ = EmailValidator.validate_single_email(recipient)
            if is_valid:
                valid_list.append(EmailValidator.sanitize_email(recipient))
            else:
                invalid_list.append(recipient)

        return len(invalid_list) == 0, valid_list, invalid_list


# Global instance
email_validator = EmailValidator()
