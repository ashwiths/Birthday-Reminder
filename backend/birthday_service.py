"""Birthday reminder CRUD logic, validation, sorting, and plan-limit enforcement."""

import calendar
from datetime import date
import re
from auth_service import enforce_plan_expiration, format_utc_iso
from config import Config
from database import get_db_connection

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_TIMINGS = {"on_day", "1_day_before", "3_days_before", "1_week_before"}
VALID_CHANNELS = {"email", "whatsapp", "both"}


def format_birthday_date(birth_month, birth_day):
    """Return a clean human-readable date string such as 'March 18'."""
    month_idx = int(birth_month)
    month_name = calendar.month_name[month_idx] if 1 <= month_idx <= 12 else ""
    return f"{month_name} {int(birth_day)}".strip()


def resolve_birthday_in_year(year, birth_month, birth_day):
    """Return the effective birthday date in `year` (maps Feb 29 to Feb 28 in non-leap years)."""
    if birth_month == 2 and birth_day == 29 and not calendar.isleap(year):
        return date(year, 2, 28)
    return date(year, birth_month, birth_day)


def compute_days_until(birth_month, birth_day, ref_date=None):
    """Compute integer days from `ref_date` until the next occurrence of `(month, day)`."""
    today = ref_date or date.today()
    month = int(birth_month)
    day = int(birth_day)
    target = resolve_birthday_in_year(today.year, month, day)
    if target < today:
        target = resolve_birthday_in_year(today.year + 1, month, day)
    return (target - today).days


def serialize_birthday(row, ref_date=None):
    """Serialize a birthdays SQLite row into a JSON-safe dict with computed fields."""
    keys = row.keys()
    month = int(row["birth_month"])
    day = int(row["birth_day"])
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "friend_name": row["friend_name"],
        "birth_month": month,
        "birth_day": day,
        "formatted_date": format_birthday_date(month, day),
        "days_until": compute_days_until(month, day, ref_date=ref_date),
        "relationship": row["relationship"] or "Best Friend",
        "message": row["message"] or "",
        "timing": row["timing"] or "on_day",
        "repeat_yearly": bool(row["repeat_yearly"]),
        "channel": row["channel"] or "email",
        "recipient_email": row["recipient_email"] or "",
        "recipient_whatsapp": row["recipient_whatsapp"] or "",
        "last_sent_year": row["last_sent_year"],
        "created_at": format_utc_iso(row["created_at"]),
        "updated_at": format_utc_iso(
            row["updated_at"] if "updated_at" in keys else row["created_at"]
        ),
    }


def _normalize_whatsapp(raw_value):
    """Strip formatting and return normalized '+<digits>' string plus raw digit count."""
    cleaned = (raw_value or "").strip()
    digits = re.sub(r"\D", "", cleaned)
    if not digits:
        return "", 0
    return f"+{digits}", len(digits)


def _validate_birthday_payload(data):
    """Validate and normalize create/update birthday payload. Returns (cleaned, error_tuple)."""
    data = data or {}
    friend_name = str(data.get("friend_name") or "").strip()
    relationship = str(data.get("relationship") or "Best Friend").strip() or "Best Friend"
    message = str(data.get("message") or "").strip()
    timing = str(data.get("timing") or "on_day").strip()
    repeat_yearly = bool(data.get("repeat_yearly", True))
    channel = str(data.get("channel") or "email").strip().lower()
    recipient_email = str(data.get("recipient_email") or "").strip().lower()
    raw_whatsapp = str(data.get("recipient_whatsapp") or "").strip()

    if not friend_name:
        return None, ({"error": "Friend's name is required."}, 400)
    if len(friend_name) > 60:
        return None, ({"error": "Friend's name must be 60 characters or fewer."}, 400)
    if len(message) > 300:
        return None, ({"error": "Message must be 300 characters or fewer."}, 400)

    try:
        birth_month = int(data.get("birth_month"))
        birth_day = int(data.get("birth_day"))
    except (TypeError, ValueError):
        return None, ({"error": "Valid birth_month and birth_day are required."}, 400)

    if not (1 <= birth_month <= 12):
        return None, ({"error": "birth_month must be between 1 and 12."}, 400)
    # Use leap year 2028 so Feb 29 is allowed while invalid dates like Feb 30 are rejected
    max_day = calendar.monthrange(2028, birth_month)[1]
    if not (1 <= birth_day <= max_day):
        return None, (
            {"error": f"birth_day must be between 1 and {max_day} for month {birth_month}."},
            400,
        )

    if timing not in VALID_TIMINGS:
        return None, ({"error": "Invalid alert timing option."}, 400)
    if channel not in VALID_CHANNELS:
        return None, ({"error": "Channel must be 'email', 'whatsapp', or 'both'."}, 400)

    stored_email = ""
    stored_whatsapp = ""

    if channel in ("email", "both"):
        if not recipient_email or not EMAIL_REGEX.match(recipient_email):
            return None, ({"error": "Please enter a valid email address."}, 400)
        stored_email = recipient_email

    if channel in ("whatsapp", "both"):
        normalized_wa, digit_count = _normalize_whatsapp(raw_whatsapp)
        if digit_count < 8 or digit_count > 15:
            return None, (
                {"error": "Please enter a valid WhatsApp number (8–15 digits including country code)."},
                400,
            )
        stored_whatsapp = normalized_wa

    return {
        "friend_name": friend_name,
        "birth_month": birth_month,
        "birth_day": birth_day,
        "relationship": relationship,
        "message": message,
        "timing": timing,
        "repeat_yearly": repeat_yearly,
        "channel": channel,
        "recipient_email": stored_email,
        "recipient_whatsapp": stored_whatsapp,
    }, None


def _get_owned_birthday(conn, user_id, birthday_id):
    """Fetch a birthday row ensuring it exists and belongs to `user_id`."""
    row = conn.execute(
        "SELECT * FROM birthdays WHERE id = ?", (birthday_id,)
    ).fetchone()
    if not row:
        return None, ({"error": "Birthday reminder not found."}, 404)
    if int(row["user_id"]) != int(user_id):
        return None, ({"error": "You do not have permission to access this reminder."}, 403)
    return row, None


def get_user_birthdays(user_id):
    """Return all birthday reminders saved by `user_id`, sorted by closest upcoming date."""
    conn = get_db_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM birthdays WHERE user_id = ?",
            (user_id,),
        ).fetchall()
    finally:
        conn.close()

    today = date.today()
    items = [serialize_birthday(r, ref_date=today) for r in rows]
    items.sort(key=lambda b: (b["days_until"], -b["id"]))
    return {"birthdays": items, "count": len(items)}, 200


def get_birthday_by_id(user_id, birthday_id):
    """Fetch a single birthday reminder owned by `user_id`."""
    conn = get_db_connection()
    try:
        row, err = _get_owned_birthday(conn, user_id, birthday_id)
        if err:
            return err
        return {"birthday": serialize_birthday(row)}, 200
    finally:
        conn.close()


def create_birthday(user_id, data):
    """Validate, enforce max_birthdays limit, and save a new birthday reminder."""
    cleaned, err = _validate_birthday_payload(data)
    if err:
        return err

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"error": "User not found."}, 404

        user_row = enforce_plan_expiration(conn, user_row)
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

        new_id = conn.insert_returning_id(
            """
            INSERT INTO birthdays (
                user_id, friend_name, birth_month, birth_day,
                relationship, message, timing, repeat_yearly,
                channel, recipient_email, recipient_whatsapp,
                created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            """,
            (
                user_id,
                cleaned["friend_name"],
                cleaned["birth_month"],
                cleaned["birth_day"],
                cleaned["relationship"],
                cleaned["message"],
                cleaned["timing"],
                cleaned["repeat_yearly"],
                cleaned["channel"],
                cleaned["recipient_email"],
                cleaned["recipient_whatsapp"],
            ),
        )
        conn.commit()
        created_row = conn.execute(
            "SELECT * FROM birthdays WHERE id = ?", (new_id,)
        ).fetchone()
    finally:
        conn.close()

    return {
        "birthday": serialize_birthday(created_row),
        "message": "Birthday reminder saved!",
    }, 201


def update_birthday(user_id, birthday_id, data):
    """Validate and update an existing birthday reminder owned by `user_id`."""
    cleaned, err = _validate_birthday_payload(data)
    if err:
        return err

    conn = get_db_connection()
    try:
        _, own_err = _get_owned_birthday(conn, user_id, birthday_id)
        if own_err:
            return own_err

        conn.execute(
            """
            UPDATE birthdays
            SET friend_name = ?, birth_month = ?, birth_day = ?,
                relationship = ?, message = ?, timing = ?, repeat_yearly = ?,
                channel = ?, recipient_email = ?, recipient_whatsapp = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
            """,
            (
                cleaned["friend_name"],
                cleaned["birth_month"],
                cleaned["birth_day"],
                cleaned["relationship"],
                cleaned["message"],
                cleaned["timing"],
                cleaned["repeat_yearly"],
                cleaned["channel"],
                cleaned["recipient_email"],
                cleaned["recipient_whatsapp"],
                birthday_id,
                user_id,
            ),
        )
        conn.commit()
        updated_row = conn.execute(
            "SELECT * FROM birthdays WHERE id = ?", (birthday_id,)
        ).fetchone()
    finally:
        conn.close()

    return {
        "birthday": serialize_birthday(updated_row),
        "message": "Birthday reminder updated!",
    }, 200


def delete_birthday(user_id, birthday_id):
    """Delete a birthday reminder owned by `user_id`."""
    conn = get_db_connection()
    try:
        _, own_err = _get_owned_birthday(conn, user_id, birthday_id)
        if own_err:
            return own_err

        conn.execute(
            "DELETE FROM birthdays WHERE id = ? AND user_id = ?",
            (birthday_id, user_id),
        )
        conn.commit()
    finally:
        conn.close()

    return {"message": "Birthday reminder deleted.", "id": birthday_id}, 200
