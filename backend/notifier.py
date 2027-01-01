"""Dry-run notification stubs for Email (Gmail SMTP) and WhatsApp (Twilio/Meta)."""

import logging
import smtplib  # noqa: F401 - reserved for live Gmail SMTP integration later

logger = logging.getLogger(__name__)


def send_email_reminder(to_email, subject, body):
    """Dry-run stub that logs what email would be sent without connecting to SMTP."""
    logger.info(
        "[DRY-RUN EMAIL] to=%s subject=%r preview=%r",
        to_email,
        subject,
        body[:80],
    )
    return {
        "channel": "email",
        "recipient": to_email,
        "subject": subject,
        "message_preview": body,
        "status": "dry_run",
    }


def send_whatsapp_reminder(to_number, message):
    """Dry-run stub that logs what WhatsApp message would be sent (no live API call)."""
    logger.info(
        "[DRY-RUN WHATSAPP] to=%s preview=%r",
        to_number,
        message[:80],
    )
    return {
        "channel": "whatsapp",
        "recipient": to_number,
        "message_preview": message,
        "status": "dry_run",
    }


def dispatch_birthday_dry_run(birthday_row):
    """Build wish preview and invoke dry-run channel stub(s) for a birthday record."""
    friend_name = birthday_row["friend_name"]
    raw_message = (birthday_row["message"] or "").strip()
    body = raw_message or f"Happy Birthday {friend_name}! 🎂"
    subject = f"🎂 Birthday Reminder: {friend_name}"
    channel = (birthday_row["channel"] or "email").lower()

    dispatches = []
    if channel in ("email", "both"):
        to_email = (birthday_row["recipient_email"] or "").strip()
        if to_email:
            dispatches.append(send_email_reminder(to_email, subject, body))
        else:
            dispatches.append(
                {
                    "channel": "email",
                    "recipient": "",
                    "message_preview": body,
                    "status": "skipped",
                }
            )

    if channel in ("whatsapp", "both"):
        to_number = (birthday_row["recipient_whatsapp"] or "").strip()
        if to_number:
            dispatches.append(send_whatsapp_reminder(to_number, body))
        else:
            dispatches.append(
                {
                    "channel": "whatsapp",
                    "recipient": "",
                    "message_preview": body,
                    "status": "skipped",
                }
            )

    return dispatches
