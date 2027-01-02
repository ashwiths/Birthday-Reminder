"""Daily IST birthday check, Gmail SMTP dispatch, dry-run helpers, and APScheduler setup."""

import calendar
from datetime import date, datetime, timedelta
import logging
import os
from apscheduler.schedulers.background import BackgroundScheduler
from auth_service import format_utc_iso
from birthday_service import (
    EMAIL_REGEX,
    _get_owned_birthday,
    format_birthday_date,
    serialize_birthday,
)
from config import Config
from database import get_db_connection
from notifier import dispatch_birthday_dry_run, send_birthday_email, send_whatsapp

logger = logging.getLogger(__name__)

TIMING_OFFSETS = {
    "on_day": 0,
    "1_day_before": 1,
    "3_days_before": 3,
    "1_week_before": 7,
}

scheduler = BackgroundScheduler(timezone="Asia/Kolkata")


def get_ist_today():
    """Return today's local date in Asia/Kolkata (IST)."""
    return datetime.now(scheduler.timezone).date()


def is_birthday_due_on(birthday_row, target_date=None):
    """Return `(is_due, target_birthday_date)` after applying timing offset & Feb 29 rules."""
    check_date = target_date or get_ist_today()
    repeat_yearly = bool(birthday_row["repeat_yearly"])
    if not repeat_yearly and birthday_row["last_sent_year"] is not None:
        return False, None

    offset_days = TIMING_OFFSETS.get(birthday_row["timing"] or "on_day", 0)
    event_date = check_date + timedelta(days=offset_days)
    birth_month = int(birthday_row["birth_month"])
    birth_day = int(birthday_row["birth_day"])

    if birth_month == event_date.month and birth_day == event_date.day:
        return True, event_date

    # In non-leap years, birthdays on Feb 29 trigger on Feb 28
    if (
        birth_month == 2
        and birth_day == 29
        and not calendar.isleap(event_date.year)
        and event_date.month == 2
        and event_date.day == 28
    ):
        return True, event_date

    return False, None


def get_due_birthdays(user_id=None, target_date=None):
    """Return serialized birthday rows due on `target_date` (scoped to `user_id` if given)."""
    check_date = target_date or get_ist_today()
    conn = get_db_connection()
    try:
        if user_id is not None:
            rows = conn.execute(
                "SELECT * FROM birthdays WHERE user_id = ? ORDER BY id ASC",
                (user_id,),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM birthdays ORDER BY id ASC").fetchall()
    finally:
        conn.close()

    due_items = []
    for row in rows:
        is_due, event_date = is_birthday_due_on(row, check_date)
        if is_due:
            item = serialize_birthday(row, ref_date=check_date)
            item["scheduled_for"] = check_date.isoformat()
            item["event_date"] = event_date.isoformat()
            due_items.append(item)

    return {"date": check_date.isoformat(), "due": due_items, "count": len(due_items)}, 200


def _serialize_reminder_log(row):
    """Serialize a reminder_logs SQLite row into a JSON-safe dict."""
    keys = row.keys()
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "birthday_id": row["birthday_id"],
        "friend_name": row["friend_name"] if "friend_name" in keys and row["friend_name"] else "",
        "channel": row["channel"],
        "recipient": row["recipient"] or "",
        "scheduled_for": row["scheduled_for"],
        "status": row["status"],
        "message_preview": row["message_preview"] or "",
        "created_at": format_utc_iso(row["created_at"]),
    }


def _insert_reminder_log(
    conn, user_id, birthday_id, channel, recipient, scheduled_for, status, message_preview
):
    """Insert a single row into `reminder_logs` and return its new ID."""
    return conn.insert_returning_id(
        """
        INSERT INTO reminder_logs (
            user_id, birthday_id, channel, recipient,
            scheduled_for, status, message_preview
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            birthday_id,
            channel,
            recipient,
            scheduled_for,
            status,
            message_preview,
        ),
    )


def run_dry_run_for_user(user_id, target_date=None):
    """Check due birthdays for `user_id` and record dry-run logs without live sending."""
    check_date = target_date or get_ist_today()
    scheduled_str = check_date.isoformat()

    conn = get_db_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM birthdays WHERE user_id = ? ORDER BY id ASC",
            (user_id,),
        ).fetchall()

        due_rows = [row for row in rows if is_birthday_due_on(row, check_date)[0]]
        inserted_ids = []

        for row in due_rows:
            dispatches = dispatch_birthday_dry_run(row)
            for dispatch in dispatches:
                inserted_ids.append(
                    _insert_reminder_log(
                        conn,
                        user_id,
                        row["id"],
                        dispatch["channel"],
                        dispatch["recipient"],
                        scheduled_str,
                        dispatch["status"],
                        dispatch["message_preview"],
                    )
                )

        conn.commit()

        entries = []
        if inserted_ids:
            placeholders = ",".join("?" for _ in inserted_ids)
            log_rows = conn.execute(
                f"""
                SELECT rl.*, b.friend_name
                FROM reminder_logs rl
                LEFT JOIN birthdays b ON b.id = rl.birthday_id
                WHERE rl.id IN ({placeholders})
                ORDER BY rl.id ASC
                """,
                inserted_ids,
            ).fetchall()
            entries = [_serialize_reminder_log(r) for r in log_rows]
    finally:
        conn.close()

    return {
        "checked_date": scheduled_str,
        "due_count": len(due_rows),
        "logged_count": len(entries),
        "entries": entries,
        "message": (
            f"Dry-run completed: {len(entries)} notification(s) logged for {len(due_rows)} due birthday(s)."
            if entries
            else f"No birthday reminders due on {scheduled_str}."
        ),
    }, 200


def get_reminder_logs(user_id, limit=50):
    """Return reminder_logs history for `user_id`, newest first."""
    safe_limit = max(1, min(int(limit or 50), 200))
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT rl.*, b.friend_name
            FROM reminder_logs rl
            LEFT JOIN birthdays b ON b.id = rl.birthday_id
            WHERE rl.user_id = ?
            ORDER BY rl.created_at DESC, rl.id DESC
            LIMIT ?
            """,
            (user_id, safe_limit),
        ).fetchall()
    finally:
        conn.close()

    logs = [_serialize_reminder_log(r) for r in rows]
    return {"logs": logs, "count": len(logs)}, 200


def check_and_send_due_reminders(target_date=None):
    """Daily job: check all birthdays due today (IST), send Gmail alerts, and log results."""
    check_date = target_date or get_ist_today()
    current_year = check_date.year
    scheduled_str = check_date.isoformat()

    summary = {
        "checked_date": scheduled_str,
        "due_count": 0,
        "sent_count": 0,
        "dry_run_count": 0,
        "failed_count": 0,
    }

    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT * FROM birthdays ORDER BY id ASC").fetchall()

        for row in rows:
            # Skip reminders already delivered in the current year
            if row["last_sent_year"] is not None and int(row["last_sent_year"]) == current_year:
                continue

            is_due, _ = is_birthday_due_on(row, check_date)
            if not is_due:
                continue

            summary["due_count"] += 1
            channel = (row["channel"] or "email").lower()
            recipient_email = (row["recipient_email"] or "").strip()
            recipient_whatsapp = (row["recipient_whatsapp"] or "").strip()
            formatted_date = format_birthday_date(row["birth_month"], row["birth_day"])
            wish_preview = (row["message"] or "").strip() or (
                f"Happy Birthday {row['friend_name']}! 🎂"
            )
            any_sent = False

            if channel in ("email", "both") and recipient_email:
                res = send_birthday_email(
                    to_email=recipient_email,
                    friend_name=row["friend_name"],
                    formatted_date=formatted_date,
                    message=wish_preview,
                    relationship=row["relationship"] or "",
                    timing=row["timing"] or "on_day",
                )
                status = res["status"]
                _insert_reminder_log(
                    conn,
                    row["user_id"],
                    row["id"],
                    "email",
                    recipient_email,
                    scheduled_str,
                    status,
                    wish_preview,
                )
                if status == "sent":
                    summary["sent_count"] += 1
                    any_sent = True
                elif status == "dry_run":
                    summary["dry_run_count"] += 1
                else:
                    summary["failed_count"] += 1

            if channel in ("whatsapp", "both") and recipient_whatsapp:
                wa_res = send_whatsapp(
                    to_number=recipient_whatsapp,
                    friend_name=row["friend_name"],
                    formatted_date=formatted_date,
                    message=wish_preview,
                )
                wa_status = wa_res["status"]
                _insert_reminder_log(
                    conn,
                    row["user_id"],
                    row["id"],
                    "whatsapp",
                    recipient_whatsapp,
                    scheduled_str,
                    wa_status,
                    wish_preview,
                )
                if wa_status == "sent":
                    summary["sent_count"] += 1
                    any_sent = True
                elif wa_status == "dry_run":
                    summary["dry_run_count"] += 1
                else:
                    summary["failed_count"] += 1

            if any_sent:
                conn.execute(
                    """
                    UPDATE birthdays
                    SET last_sent_year = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                    """,
                    (current_year, row["id"]),
                )
                conn.execute(
                    """
                    UPDATE users
                    SET reminders_sent = COALESCE(reminders_sent, 0) + 1
                    WHERE id = ?
                    """,
                    (row["user_id"],),
                )

        conn.commit()
    finally:
        conn.close()

    logger.info(
        "[Auto Scheduler] date=%s due=%d sent=%d dry_run=%d failed=%d",
        summary["checked_date"],
        summary["due_count"],
        summary["sent_count"],
        summary["dry_run_count"],
        summary["failed_count"],
    )
    return summary


def test_send_reminder(user, data):
    """Send (or dry-run) a test email or WhatsApp reminder and record in `reminder_logs`."""
    data = data or {}
    channel = str(data.get("channel") or "email").strip().lower()
    if channel not in ("email", "whatsapp"):
        return {
            "ok": False,
            "status": "failed",
            "error": "Channel must be 'email' or 'whatsapp'.",
        }, 400

    raw_birthday_id = data.get("birthday_id")
    today_ist = get_ist_today()
    birthday_id = None

    conn = get_db_connection()
    try:
        if raw_birthday_id is not None:
            try:
                birthday_id = int(raw_birthday_id)
            except (TypeError, ValueError):
                return {"ok": False, "status": "failed", "error": "Invalid birthday_id."}, 400

            row, own_err = _get_owned_birthday(conn, user["id"], birthday_id)
            if own_err:
                err_body, err_code = own_err
                return {
                    "ok": False,
                    "status": "failed",
                    "error": err_body["error"],
                }, err_code

            to_email = (data.get("to_email") or row["recipient_email"] or "").strip()
            recipient_whatsapp = (
                data.get("recipient_whatsapp")
                or data.get("to_number")
                or row["recipient_whatsapp"]
                or ""
            ).strip()
            friend_name = (data.get("friend_name") or row["friend_name"]).strip()
            formatted_date = (
                data.get("formatted_date")
                or format_birthday_date(row["birth_month"], row["birth_day"])
            )
            message = (
                data.get("message")
                if data.get("message") is not None
                else (row["message"] or "")
            )
            relationship = data.get("relationship") or row["relationship"] or ""
            timing = data.get("timing") or row["timing"] or "on_day"
        else:
            to_email = (data.get("to_email") or user.get("email") or "").strip()
            recipient_whatsapp = (
                data.get("recipient_whatsapp") or data.get("to_number") or ""
            ).strip()
            friend_name = (
                data.get("friend_name") or user.get("username") or "Friend"
            ).strip()
            formatted_date = (
                data.get("formatted_date")
                or format_birthday_date(today_ist.month, today_ist.day)
            )
            message = (
                data.get("message")
                if data.get("message") is not None
                else f"Happy Birthday {friend_name}! 🎂 (Test reminder from ENJOY)"
            )
            relationship = data.get("relationship") or "Best Friend"
            timing = data.get("timing") or "on_day"

        if channel == "whatsapp":
            digits = "".join(ch for ch in recipient_whatsapp if ch.isdigit())
            if len(digits) < 8 or len(digits) > 15:
                return {
                    "ok": False,
                    "status": "failed",
                    "error": "Please provide a valid WhatsApp number (8–15 digits including country code).",
                }, 400
            recipient_target = f"+{digits}"
            res = send_whatsapp(
                to_number=recipient_target,
                friend_name=friend_name,
                formatted_date=formatted_date,
                message=message,
            )
        else:
            if not to_email or not EMAIL_REGEX.match(to_email):
                return {
                    "ok": False,
                    "status": "failed",
                    "error": "Please provide a valid recipient email address.",
                }, 400
            recipient_target = to_email
            res = send_birthday_email(
                to_email=to_email,
                friend_name=friend_name,
                formatted_date=formatted_date,
                message=message,
                relationship=relationship,
                timing=timing,
            )

        wish_preview = (message or "").strip() or f"Happy Birthday {friend_name}! 🎂"
        _insert_reminder_log(
            conn,
            user["id"],
            birthday_id,
            channel,
            recipient_target,
            today_ist.isoformat(),
            res["status"],
            wish_preview,
        )
        conn.commit()
    finally:
        conn.close()

    label = "WhatsApp message" if channel == "whatsapp" else "email"
    cred_note = (
        "Meta WhatsApp credentials not configured yet"
        if channel == "whatsapp"
        else "Gmail SMTP credentials not configured yet"
    )
    if res["status"] == "sent":
        friendly_msg = f"Test {label} sent to {recipient_target}!"
    elif res["status"] == "dry_run":
        friendly_msg = f"Dry-run logged for {recipient_target} ({cred_note})."
    else:
        friendly_msg = f"Failed to send test {label} to {recipient_target}."

    return {
        "ok": res["ok"],
        "status": res["status"],
        "channel": channel,
        "message": friendly_msg,
        "error": res["error"],
    }, (200 if res["ok"] else 502)


# Backward-compatible alias for scheduler job invocation
check_birthdays_job = check_and_send_due_reminders


def _build_minute_expression(interval_min):
    """Build a cron minute list such as '0,15,30,45' from interval minutes."""
    step = max(1, min(int(interval_min or 15), 60))
    return ",".join(str(m) for m in range(0, 60, step))


def _is_within_reminder_window(now_ist, start_hour, end_hour):
    """Return True when `now_ist` falls within [start_hour:00, end_hour:00] inclusive."""
    if start_hour < end_hour:
        return (start_hour <= now_ist.hour < end_hour) or (
            now_ist.hour == end_hour and now_ist.minute == 0
        )
    return now_ist.hour == start_hour and now_ist.minute == 0


def init_scheduler(app=None):
    """Register 12:00 AM–6:00 AM IST catch-up cron jobs and start APScheduler once."""
    start_hour = max(0, min(int(Config.REMINDER_WINDOW_START_HOUR), 23))
    end_hour = max(start_hour, min(int(Config.REMINDER_WINDOW_END_HOUR), 23))
    interval_min = max(1, min(int(Config.REMINDER_CHECK_INTERVAL_MIN), 60))
    minute_expr = _build_minute_expression(interval_min)

    if end_hour > start_hour:
        hour_expr = f"{start_hour}-{end_hour - 1}"
        scheduler.add_job(
            check_and_send_due_reminders,
            trigger="cron",
            hour=hour_expr,
            minute=minute_expr,
            timezone="Asia/Kolkata",
            id="daily_birthday_check",
            replace_existing=True,
        )
        scheduler.add_job(
            check_and_send_due_reminders,
            trigger="cron",
            hour=end_hour,
            minute=0,
            timezone="Asia/Kolkata",
            id="daily_birthday_final_check",
            replace_existing=True,
        )
    else:
        scheduler.add_job(
            check_and_send_due_reminders,
            trigger="cron",
            hour=start_hour,
            minute=0,
            timezone="Asia/Kolkata",
            id="daily_birthday_check",
            replace_existing=True,
        )

    should_start = True
    if app is not None and app.debug:
        should_start = os.environ.get("WERKZEUG_RUN_MAIN") == "true"

    if should_start and not scheduler.running:
        scheduler.start()
        print(
            f"[APScheduler] Window active: {start_hour:02d}:00–{end_hour:02d}:00 IST "
            f"(every {interval_min} min + final check at {end_hour:02d}:00 IST)",
            flush=True,
        )
        for job in scheduler.get_jobs():
            print(
                f"  • Job '{job.id}': trigger={job.trigger} | next_run={job.next_run_time}",
                flush=True,
            )

        now_ist = datetime.now(scheduler.timezone)
        if _is_within_reminder_window(now_ist, start_hour, end_hour):
            print(
                f"[APScheduler] Startup time {now_ist.strftime('%H:%M')} IST is inside "
                f"{start_hour:02d}:00–{end_hour:02d}:00 window — running catch-up check now...",
                flush=True,
            )
            try:
                summary = check_and_send_due_reminders(target_date=now_ist.date())
                print(f"[APScheduler] Startup catch-up summary: {summary}", flush=True)
            except Exception as exc:
                logger.exception("[APScheduler] Startup catch-up failed: %s", exc)

    return scheduler
