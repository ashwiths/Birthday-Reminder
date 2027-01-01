"""Daily birthday matching, dry-run reminder engine, and APScheduler setup."""

import calendar
from datetime import date, timedelta
import logging
import os
from apscheduler.schedulers.background import BackgroundScheduler
from birthday_service import serialize_birthday
from config import Config
from database import get_db_connection
from notifier import dispatch_birthday_dry_run

logger = logging.getLogger(__name__)

TIMING_OFFSETS = {
    "on_day": 0,
    "1_day_before": 1,
    "3_days_before": 3,
    "1_week_before": 7,
}

scheduler = BackgroundScheduler()


def is_birthday_due_on(birthday_row, target_date=None):
    """Return `(is_due, target_birthday_date)` after applying timing offset & Feb 29 rules."""
    check_date = target_date or date.today()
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
    check_date = target_date or date.today()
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
        "friend_name": row["friend_name"] if "friend_name" in keys else "",
        "channel": row["channel"],
        "recipient": row["recipient"] or "",
        "scheduled_for": row["scheduled_for"],
        "status": row["status"],
        "message_preview": row["message_preview"] or "",
        "created_at": row["created_at"],
    }


def run_dry_run_for_user(user_id, target_date=None):
    """Check due birthdays for `user_id` and record dry-run logs without live sending."""
    check_date = target_date or date.today()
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
                cursor = conn.execute(
                    """
                    INSERT INTO reminder_logs (
                        user_id, birthday_id, channel, recipient,
                        scheduled_for, status, message_preview
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        row["id"],
                        dispatch["channel"],
                        dispatch["recipient"],
                        scheduled_str,
                        dispatch["status"],
                        dispatch["message_preview"],
                    ),
                )
                inserted_ids.append(cursor.lastrowid)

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
    """Return dry-run/delivery reminder logs for `user_id`, newest first."""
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


def check_birthdays_job():
    """Scheduled daily job running non-destructive dry-run birthday checks."""
    today = date.today()
    due_payload, _ = get_due_birthdays(user_id=None, target_date=today)
    logger.info(
        "[Daily Scheduler] date=%s due_birthdays=%d (dry-run mode)",
        today.isoformat(),
        due_payload["count"],
    )
    return due_payload


def init_scheduler(app=None):
    """Register daily cron job and start APScheduler safely without reloader duplicates."""
    if not scheduler.get_job("daily_birthday_check"):
        scheduler.add_job(
            check_birthdays_job,
            trigger="cron",
            hour=Config.SCHEDULER_HOUR,
            minute=Config.SCHEDULER_MINUTE,
            id="daily_birthday_check",
            replace_existing=True,
        )

    should_start = True
    if app is not None and app.debug:
        should_start = os.environ.get("WERKZEUG_RUN_MAIN") == "true"

    if should_start and not scheduler.running:
        scheduler.start()

    return scheduler
