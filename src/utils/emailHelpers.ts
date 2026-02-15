// Helper function to send alert email via backend API
export async function sendAlertEmail(alertId: string, recipientEmail: string, subject?: string, message?: string) {
  const response = await fetch(`http://localhost:8000/api/v1/alerts/${alertId}/resend-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      recipient_email: recipientEmail,
      subject: subject || '',
      message: message || ''
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to send email');
  }
  
  return await response.json();
}

// Email validation helper
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

