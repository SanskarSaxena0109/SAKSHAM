from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any


class EmailProvider(ABC):
    """
    Abstract base class for email providers.
    This interface allows easy swapping between SMTP, SendGrid, Mailgun, etc.
    """
    
    @abstractmethod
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
        """
        Send an email.
        
        Args:
            subject: Email subject
            recipient: Primary recipient email
            html_body: HTML version of email body
            text_body: Plain text version of email body
            cc: List of CC recipients
            bcc: List of BCC recipients
            attachments: List of attachment dicts with 'filename' and 'content'
            sender_email: Override default sender email
            sender_name: Override default sender name
            
        Returns:
            Dict with 'success' (bool) and 'message_id' (str) or 'error' (str)
        """
        pass
    
    @abstractmethod
    async def verify_connection(self) -> bool:
        """Verify that the email provider connection is working"""
        pass
