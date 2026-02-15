"""
Quick Test Script for Alert Email Integration
Run this to verify email configuration is working
"""

import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from app.services.alert_email_service import alert_email_service


async def test_alert_email():
    """Test sending an alert notification email"""
    
    print("🧪 Testing Alert Email Integration...")
    print("-" * 60)
    
    # Test data
    test_data = {
        "alert_id": "ALT-TEST123",
        "alert_title": "Test Alert - Email Integration",
        "alert_type": "violation",
        "severity": "high",
        "description": "This is a test alert to verify email integration is working correctly.",
        "raised_by": "test-officer",
        "priority": 85,
        "financial_impact": 50000.00,
        "parcel_id": "TEST-PARCEL-001",
        "parcel_khasra": "123/4",
        "parcel_plot": "Plot-456",
        "parcel_owner": "Test Owner",
        "parcel_location": "Test Village, Test Tehsil, Test District",
        "recipient_emails": ["test@example.com"],  # Replace with your email
    }
    
    print(f"📧 Sending test email to: {test_data['recipient_emails']}")
    print(f"Alert: {test_data['alert_title']}")
    print(f"Severity: {test_data['severity'].upper()}")
    print("-" * 60)
    
    try:
        result = await alert_email_service.send_alert_created_notification(**test_data)
        
        print("✅ Email sent successfully!")
        print(f"Result: {result}")
        print("\n📬 Check your inbox for the test email.")
        
    except Exception as e:
        print(f"❌ Error sending email: {str(e)}")
        print("\nTroubleshooting:")
        print("1. Check your .env file has correct SMTP credentials")
        print("2. For Gmail, use App Password (not regular password)")
        print("3. Verify SMTP_USER and SMTP_PASSWORD are set")
        print("\nSee ALERT_EMAIL_SETUP.md for detailed setup instructions.")
        return False
    
    return True


if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("  AEGIS-X Alert Email Integration Test")
    print("=" * 60 + "\n")
    
    # Check if .env exists
    env_file = Path(__file__).parent / ".env"
    if not env_file.exists():
        print("⚠️  Warning: .env file not found!")
        print("Please create .env file with SMTP configuration.")
        print("See .env.example for template.\n")
        sys.exit(1)
    
    # Run test
    success = asyncio.run(test_alert_email())
    
    print("\n" + "=" * 60)
    if success:
        print("✅ Test completed successfully!")
        print("Email integration is working correctly.")
    else:
        print("❌ Test failed. Check error messages above.")
    print("=" * 60 + "\n")
