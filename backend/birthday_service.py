"""Birthday reminder CRUD logic, validation, and plan-limit enforcement."""

import calendar
import re
from config import Config
from database import get_db_connection

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_TIMINGS = {"on_day", "1_day_before", "3_days_before", "1_week_before"}
VALID_CHANNELS = {"email", "whatsapp", "both"}


def serialize_birthday(row):
    """Serialize a birthdays SQLite row into a JSON-safe dict."""
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "friend_name": row["friend_name"],
        "birth_month": int(row["birth_month"]),
        "birth_day": int(row["birth_day"]),
        "relationship": row["relationship"] or "Best Friend",
        "message": row["message"] or "",
        "timing": row["timing"] or "on_day",
        "repeat_yearly": bool(row["repeat_yearly"]),
        "channel": row["channel"] or "email",
        "recipient_email": row["recipient_email"] or "",
        "recipient_whatsapp": row["recipient_whatsapp"] or "",
        "last_sent_year": row["last_sent_year"],
        "created_at": row["created_at"],
    }


def _normalize_whatsapp(raw_value):
    """Strip formatting and return normalized '+<digits>' string plus raw digit count."""
    cleaned = (raw_value or "").strip()
    digits = re.sub(r"\D", "", cleaned)
    if not digits:
        return "", 0
    return f"+{digits}", len(digits)


def get_user_birthdays(user_id):
    """Return all birthday reminders saved by the given user."""
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT * FROM birthdays
            WHERE user_id = ?
            ORDER BY birth_month ASC, birth_day ASC, id DESC
            """,
            (user_id,),
        ).fetchall()
    finally:
        conn.close()

    items = [serialize_birthday(r) for r in rows]
    return {"birthdays": items, "count": len(items)}, 200


def create_birthday(user_id, data):
    """Validate, enforce max_birthdays limit, and save a new birthday reminder."""
    data = data or {}
    friend_name = str(data.get("friend_name") or "").strip()
    relationship = str(data.get("relationship") or "Best Friend").strip() or "Best Friend"
    message = str(data.get("message") or "").strip()
    timing = str(data.get("timing") or "on_day").strip()
    repeat_yearly = 1 if data.get("repeat_yearly", True) else 0
    channel = str(data.get("channel") or "email").strip().lower()
    recipient_email = str(data.get("recipient_email") or "").strip().lower()
    raw_whatsapp = str(data.get("recipient_whatsapp") or "").strip()

    if not friend_name:
        return {"error": "Friend's name is required."}, 400
    if len(friend_name) > 60:
        return {"error": "Friend's name must be 60 characters or fewer."}, 400
    if len(message) > 300:
        return {"error": "Message must be 300 characters or fewer."}, 400

    try:
        birth_month = int(data.get("birth_month"))
        birth_day = int(data.get("birth_day"))
    except (TypeError, ValueError):
        return {"error": "Valid birth_month and birth_day are required."}, 400

    if not (1 <= birth_month <= 12):
        return {"error": "birth_month must be between 1 and 12."}, 400
    # Use leap year 2028 so Feb 29 is allowed while invalid dates like Feb 30 are rejected
    max_day = calendar.monthrange(2028, birth_month)[1]
    if not (1 <= birth_day <= max_day):
        return {"error": f"birth_day must be between 1 and {max_day} for month {birth_month}."}, 400

    if timing not in VALID_TIMINGS:
        return {"error": "Invalid alert timing option."}, 400
    if channel not in VALID_CHANNELS:
        return {"error": "Channel must be 'email', 'whatsapp', or 'both'."}, 400

    stored_email = ""
    stored_whatsapp = ""

    if channel in ("email", "both"):
        if not recipient_email or not EMAIL_REGEX.match(recipient_email):
            return {"error": "Please enter a valid email address."}, 400
        stored_email = recipient_email

    if channel in ("whatsapp", "both"):
        normalized_wa, digit_count = _normalize_whatsapp(raw_whatsapp)
        if digit_count < 8 or digit_count > 15:
            return {"error": "Please enter a valid WhatsApp number (8–15 digits including country code)."}, 400
        stored_whatsapp = normalized_wa

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT id, max_birthdays FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"error": "User not found."}, 404

        max_birthdays = (
            int(user_row["max_birthdays"])
            if user_row["max_birthdays"] is not None
            else Config.FREE_LIMIT
        )
        current_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM birthdays WHERE user_id = ?", (user_id,)
        ).fetchone()["cnt"]

        if max_birthdays != -1 and current_count >= max_birthdays:
            return {
                "error": "Plan limit reached",
                "upgrade_required": True,
                "current_count": int(current_count),
                "max_birthdays": max_birthdays,
            }, 403

        cursor = conn.execute(
            """
            INSERT INTO birthdays (
                user_id, friend_name, birth_month, birth_day,
                relationship, message, timing, repeat_yearly,
                channel, recipient_email, recipient_whatsapp
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                friend_name,
                birth_month,
                birth_day,
                relationship,
                message,
                timing,
                repeat_yearly,
                channel,
                stored_email,
                stored_whatsapp,
            ),
        )
        conn.commit()
        created_row = conn.execute(
            "SELECT * FROM birthdays WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    finally:
        conn.close()

    return {
        "birthday": serialize_birthday(created_row),
        "message": "Birthday reminder saved!",
    }, 201


def delete_birthday(user_id, birthday_id):
    """Delete a birthday reminder owned by the given user."""
    conn = get_db_connection()
    try:
        cursor = conn.execute(
            "DELETE FROM birthdays WHERE id = ? AND user_id = ?",
            (birthday_id, user_id),
        )
        conn.commit()
        deleted = cursor.rowcount
    finally:
        conn.close()

    if deleted == 0:
        return {"error": "Birthday reminder not found."}, 404

    return {"message": "Birthday reminder deleted.", "id": birthday_id}, 200
