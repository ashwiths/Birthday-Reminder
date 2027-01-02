"""Real Gmail SMTP email sender and WhatsApp placeholder stub."""

from email.message import EmailMessage
import html
import logging
import re
import smtplib
import ssl
import requests
from config import Config

logger = logging.getLogger(__name__)

TIMING_LABELS = {
    "on_day": "On the day",
    "1_day_before": "1 day before",
    "3_days_before": "3 days before",
    "1_week_before": "1 week before",
}


def _build_wish_body(friend_name, message):
    clean = (message or "").strip()
    return clean or f"Happy Birthday {friend_name}! 🎂"


def _build_email_html(
    friend_name,
    formatted_date,
    wish_body,
    relationship="",
    timing="on_day",
):
    """Build an ENJOY · Birthday Reminder themed HTML email body."""
    safe_name = html.escape(friend_name)
    safe_date = html.escape(formatted_date)
    safe_wish = html.escape(wish_body)
    safe_relation = html.escape((relationship or "").strip())
    safe_timing = html.escape(TIMING_LABELS.get(timing or "on_day", "On the day"))

    meta_parts = [safe_timing]
    if safe_relation:
        meta_parts.insert(0, safe_relation)
    meta_line = " &middot; ".join(meta_parts)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Birthday Reminder</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f6f3;font-family:'Montserrat',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#0A0A0A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8f6f3;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#ffffff;border-radius:24px;border:1px solid #e6e0da;padding:32px 28px;box-shadow:0 12px 30px rgba(10,10,10,0.05);">
          <tr>
            <td align="left" style="padding-bottom:18px;border-bottom:1px dashed #e5dfd9;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding-right:10px;">
                    <span style="display:inline-block;font-weight:900;font-size:18px;letter-spacing:0.04em;color:#0A0A0A;">ENJOY</span>
                  </td>
                  <td>
                    <span style="display:inline-block;background-color:#e5392d;color:#ffffff;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;padding:4px 10px;border-radius:999px;">Birthday Reminder</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top:22px;">
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#e5392d;">{safe_date}</p>
              <h1 style="margin:0;font-size:26px;line-height:1.15;font-weight:800;color:#0A0A0A;">Don&apos;t miss {safe_name}&apos;s birthday!</h1>
              <p style="margin:8px 0 0 0;font-size:13px;font-weight:600;color:#6E665F;">{meta_line}</p>
            </td>
          </tr>
          <tr>
            <td style="padding-top:22px;">
              <p style="margin:0 0 8px 0;font-size:10.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#8a827b;">Your Saved Wish Note</p>
              <div style="background-color:#FAF7F4;border:1px solid #ebe4dd;border-radius:16px;padding:16px 18px;font-size:15px;line-height:1.55;font-weight:500;color:#1F1F1F;white-space:pre-wrap;">{safe_wish}</div>
            </td>
          </tr>
          <tr>
            <td style="padding-top:20px;">
              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#525252;">Tip: Just copy &amp; paste the wish above and send it straight to <strong style="color:#0A0A0A;">{safe_name}</strong>.</p>
            </td>
          </tr>
          <tr>
            <td style="padding-top:22px;border-top:1px solid #efebe7;">
              <p style="margin:0;font-size:11px;font-weight:700;color:#8a827b;">ENJOY &middot; Birthday Reminder &mdash; Good friends don&apos;t forget.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_birthday_email(
    to_email,
    friend_name,
    formatted_date,
    message,
    relationship="",
    timing="on_day",
):
    """Send a themed birthday reminder email via Gmail SMTP_SSL (or dry_run if unconfigured)."""
    clean_to = (to_email or "").strip()
    if not clean_to:
        return {"ok": False, "status": "failed", "error": "Recipient email is missing."}

    clean_name = (friend_name or "Friend").strip() or "Friend"
    clean_date = (formatted_date or "Today").strip() or "Today"
    wish_body = _build_wish_body(clean_name, message)
    subject = f"🎂 Birthday Reminder: {clean_name} ({clean_date})"

    smtp_email = (Config.SMTP_EMAIL or "").strip()
    smtp_password = (Config.SMTP_APP_PASSWORD or "").replace(" ", "").strip()
    if not smtp_email or not smtp_password:
        logger.info(
            "[DRY-RUN EMAIL] SMTP credentials missing; skipping live send to=%s subject=%r",
            clean_to,
            subject,
        )
        return {"ok": True, "status": "dry_run", "error": ""}

    timing_label = TIMING_LABELS.get(timing or "on_day", "On the day")
    relation_part = f" | Relation: {relationship}" if (relationship or "").strip() else ""
    plain_text = (
        f"ENJOY · Birthday Reminder\n\n"
        f"Don't forget! {clean_name}'s birthday is {clean_date}.\n"
        f"Alert timing: {timing_label}{relation_part}\n\n"
        f"Your Saved Wish Note:\n{wish_body}\n\n"
        f"Tip: Copy & paste this wish directly to {clean_name}."
    )
    html_body = _build_email_html(
        clean_name, clean_date, wish_body, relationship=relationship, timing=timing
    )

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"ENJOY · Birthday Reminder <{smtp_email}>"
    msg["To"] = clean_to
    msg.set_content(plain_text)
    msg.add_alternative(html_body, subtype="html")

    try:
        context = ssl.create_default_context()
        if int(Config.SMTP_PORT) == 465:
            with smtplib.SMTP_SSL(
                Config.SMTP_HOST, int(Config.SMTP_PORT), context=context, timeout=15
            ) as server:
                server.login(smtp_email, smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(
                Config.SMTP_HOST, int(Config.SMTP_PORT), timeout=15
            ) as server:
                server.starttls(context=context)
                server.login(smtp_email, smtp_password)
                server.send_message(msg)

        logger.info("[SMTP EMAIL SENT] to=%s subject=%r", clean_to, subject)
        return {"ok": True, "status": "sent", "error": ""}
    except smtplib.SMTPAuthenticationError:
        logger.error("[SMTP AUTH FAILED] Check SMTP_EMAIL and SMTP_APP_PASSWORD.")
        return {
            "ok": False,
            "status": "failed",
            "error": "Gmail SMTP authentication failed — verify SMTP_EMAIL and App Password.",
        }
    except (smtplib.SMTPException, OSError) as exc:
        logger.error("[SMTP SEND ERROR] to=%s err=%s", clean_to, exc)
        return {"ok": False, "status": "failed", "error": str(exc)}


def _sanitize_template_param(value):
    """Collapse newlines/tabs/extra spaces required by Meta WhatsApp template body params."""
    return " ".join(str(value or "").split())


def send_whatsapp(to_number, friend_name="", formatted_date="", message=""):
    """Send a birthday reminder via Meta WhatsApp Cloud API (or dry_run if unconfigured)."""
    clean_to = re.sub(r"\D", "", str(to_number or ""))
    if not clean_to:
        return {
            "ok": False,
            "status": "failed",
            "error": "Recipient WhatsApp number is missing.",
        }

    if not Config.WHATSAPP_ENABLED:
        logger.info("[WHATSAPP DISABLED] skipping to=%s", clean_to)
        return {"ok": True, "status": "dry_run", "error": ""}

    token = (Config.META_WHATSAPP_TOKEN or "").strip()
    phone_id = (Config.META_PHONE_NUMBER_ID or "").strip()
    if not token or not phone_id:
        logger.info(
            "[DRY-RUN WHATSAPP] Meta credentials missing; skipping live send to=%s",
            clean_to,
        )
        return {"ok": True, "status": "dry_run", "error": ""}

    graph_version = (Config.META_GRAPH_VERSION or "v25.0").strip()
    template_name = (Config.META_TEMPLATE_NAME or "hello_world").strip()
    template_lang = (Config.META_TEMPLATE_LANG or "en_US").strip()
    url = f"https://graph.facebook.com/{graph_version}/{phone_id}/messages"

    template_obj = {
        "name": template_name,
        "language": {"code": template_lang},
    }
    if template_name != "hello_world":
        clean_name = (friend_name or "Friend").strip() or "Friend"
        clean_date = (formatted_date or "Today").strip() or "Today"
        wish_body = _build_wish_body(clean_name, message)
        template_obj["components"] = [
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": _sanitize_template_param(clean_name)},
                    {"type": "text", "text": _sanitize_template_param(clean_date)},
                    {"type": "text", "text": _sanitize_template_param(wish_body)},
                ],
            }
        ]

    payload = {
        "messaging_product": "whatsapp",
        "to": clean_to,
        "type": "template",
        "template": template_obj,
    }
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=15)
        if 200 <= response.status_code < 300:
            logger.info(
                "[WHATSAPP SENT] to=%s template=%s http=%d",
                clean_to,
                template_name,
                response.status_code,
            )
            return {"ok": True, "status": "sent", "error": ""}

        try:
            err_json = response.json()
            err_msg = (
                err_json.get("error", {}).get("message")
                or f"Meta API HTTP {response.status_code}"
            )
        except ValueError:
            err_msg = f"Meta API HTTP {response.status_code}"

        logger.error(
            "[WHATSAPP FAILED] to=%s http=%d err=%s",
            clean_to,
            response.status_code,
            err_msg,
        )
        return {"ok": False, "status": "failed", "error": err_msg}
    except requests.RequestException as exc:
        logger.error("[WHATSAPP ERROR] to=%s err=%s", clean_to, exc)
        return {"ok": False, "status": "failed", "error": str(exc)}


# Backward-compatible alias
send_whatsapp_reminder = send_whatsapp


def dispatch_birthday_dry_run(birthday_row):
    """Build wish preview and log channel dry-run entries without live SMTP/WhatsApp."""
    friend_name = birthday_row["friend_name"]
    body = _build_wish_body(friend_name, birthday_row["message"])
    channel = (birthday_row["channel"] or "email").lower()

    dispatches = []
    if channel in ("email", "both"):
        to_email = (birthday_row["recipient_email"] or "").strip()
        if to_email:
            logger.info("[DRY-RUN PREVIEW EMAIL] to=%s preview=%r", to_email, body[:80])
            dispatches.append(
                {
                    "channel": "email",
                    "recipient": to_email,
                    "message_preview": body,
                    "status": "dry_run",
                }
            )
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
            logger.info("[DRY-RUN PREVIEW WHATSAPP] to=%s preview=%r", to_number, body[:80])
            dispatches.append(
                {
                    "channel": "whatsapp",
                    "recipient": to_number,
                    "message_preview": body,
                    "status": "dry_run",
                }
            )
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
