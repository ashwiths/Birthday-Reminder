"""Email (Gmail SMTP) and WhatsApp (Twilio / Meta Cloud API) sender stubs."""

import smtplib  # noqa: F401 - reserved for Gmail SMTP implementation


def send_email_reminder(to_email, subject, body):
    """Placeholder for sending a birthday reminder email via Gmail SMTP."""
    # TODO: Implement Gmail SMTP sending logic
    pass


def send_whatsapp_reminder(to_number, message):
    """Placeholder for sending a WhatsApp reminder via Twilio or Meta Cloud API."""
    # TODO: Implement Twilio / Meta Cloud API integration
    pass
