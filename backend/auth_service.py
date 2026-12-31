"""Authentication business logic (password hashing, JWT, Google OAuth, SQLite queries)."""

import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
import jwt
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from werkzeug.security import check_password_hash, generate_password_hash
from config import Config
from database import get_db_connection

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def serialize_user(row):
    """Return safe public user fields (never exposes password_hash)."""
    keys = row.keys()
    return {
        "id": row["id"],
        "username": row["username"],
        "email": row["email"],
        "reminders_sent": int(row["reminders_sent"] or 0),
        "is_paid": bool(row["is_paid"]),
        "plan": row["plan"] if "plan" in keys and row["plan"] else "free",
        "max_birthdays": (
            int(row["max_birthdays"])
            if "max_birthdays" in keys and row["max_birthdays"] is not None
            else Config.FREE_LIMIT
        ),
        "plan_expires_at": row["plan_expires_at"] if "plan_expires_at" in keys else None,
        "avatar_url": row["avatar_url"] if "avatar_url" in keys and row["avatar_url"] else "",
        "auth_provider": (
            row["auth_provider"] if "auth_provider" in keys and row["auth_provider"] else "local"
        ),
        "created_at": row["created_at"],
    }


def build_plan_expiry_iso(days=365):
    """Return a UTC ISO-8601 timestamp string `days` from now."""
    return (
        (datetime.now(timezone.utc) + timedelta(days=days))
        .replace(microsecond=0)
        .isoformat()
        .replace("+00:00", "Z")
    )


def _get_initial_plan_defaults():
    """Return default (plan, max_birthdays, is_paid, plan_expires_at) for new accounts."""
    if Config.TESTING_UNLIMITED_PLAN:
        return "unlimited", -1, 1, build_plan_expiry_iso(365)
    return "free", Config.FREE_LIMIT, 0, None


def create_access_token(user_id):
    """Generate a signed HS256 JWT token for the given user ID."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(hours=Config.JWT_EXPIRES_HOURS),
    }
    return jwt.encode(payload, Config.SECRET_KEY, algorithm="HS256")


def decode_access_token(token):
    """Decode and verify a JWT token, returning the payload or None."""
    try:
        return jwt.decode(token, Config.SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def extract_bearer_token(auth_header):
    """Extract the raw token from an Authorization: Bearer <token> header."""
    if not auth_header:
        return None
    parts = auth_header.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def _build_unique_username(conn, preferred_name, email):
    """Derive a unique username from Google display name or email prefix."""
    base = (preferred_name or "").strip() or (email.split("@", 1)[0] if email else "User")
    candidate = base
    suffix = 2
    while conn.execute(
        "SELECT 1 FROM users WHERE LOWER(username) = LOWER(?)", (candidate,)
    ).fetchone():
        candidate = f"{base}_{suffix}"
        suffix += 1
    return candidate


def signup_user(username, email, password):
    """Validate and register a new user. Returns (response_dict, status_code)."""
    username = (username or "").strip()
    email = (email or "").strip().lower()
    password = password or ""

    if not username or not email or not password:
        return {"error": "Username, email, and password are required."}, 400
    if len(username) < 2:
        return {"error": "Username must be at least 2 characters."}, 400
    if not EMAIL_REGEX.match(email):
        return {"error": "Please enter a valid email address."}, 400
    if len(password) < 6:
        return {"error": "Password must be at least 6 characters."}, 400

    password_hash = generate_password_hash(password)
    conn = get_db_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)",
            (username, email),
        ).fetchone()
        if existing:
            return {"error": "Email/Username already taken."}, 409

        plan, max_birthdays, is_paid, plan_expires_at = _get_initial_plan_defaults()
        cursor = conn.execute(
            """
            INSERT INTO users (
                username, email, password_hash, is_paid,
                plan, max_birthdays, plan_expires_at, auth_provider
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'local')
            """,
            (username, email, password_hash, is_paid, plan, max_birthdays, plan_expires_at),
        )
        conn.commit()
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    except sqlite3.IntegrityError:
        return {"error": "Email/Username already taken."}, 409
    finally:
        conn.close()

    token = create_access_token(user_row["id"])
    return {"token": token, "user": serialize_user(user_row)}, 201


def login_user(identifier, password):
    """Authenticate by username or email + password. Returns (response_dict, status_code)."""
    identifier = (identifier or "").strip()
    password = password or ""

    if not identifier or not password:
        return {"error": "Username/email and password are required."}, 400

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            """
            SELECT * FROM users
            WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
            """,
            (identifier, identifier),
        ).fetchone()
    finally:
        conn.close()

    if not user_row or not check_password_hash(user_row["password_hash"], password):
        return {"error": "Invalid credentials."}, 401

    token = create_access_token(user_row["id"])
    return {"token": token, "user": serialize_user(user_row)}, 200


def authenticate_google_user(credential):
    """Verify a Google ID token and sign in or create the matching SQLite user."""
    if not credential or not isinstance(credential, str):
        return {"error": "Google credential token is required."}, 400

    if not Config.GOOGLE_CLIENT_ID:
        return {"error": "Google OAuth is not configured on the server."}, 503

    try:
        idinfo = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            Config.GOOGLE_CLIENT_ID,
            clock_skew_in_seconds=10,
        )
    except ValueError as exc:
        print(f"[Google Auth] Verification failed: {exc}", flush=True)
        msg = str(exc)
        if "too early" in msg.lower():
            return {
                "error": (
                    "System clock is behind Google server time. "
                    "Please turn on 'Set time automatically' (or click 'Sync now') "
                    "in Windows Date & Time settings and try again."
                )
            }, 401
        return {"error": f"Invalid or expired Google token: {msg}"}, 401
    except Exception as exc:
        print(f"[Google Auth] Unexpected verification error: {exc}", flush=True)
        return {"error": "Failed to verify Google token."}, 401

    google_id = idinfo.get("sub")
    email = (idinfo.get("email") or "").strip().lower()
    email_verified = bool(idinfo.get("email_verified"))
    name = (idinfo.get("name") or "").strip()
    picture = (idinfo.get("picture") or "").strip()

    if not google_id or not email or not email_verified:
        return {"error": "Google account must have a verified email address."}, 401

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE google_id = ? OR LOWER(email) = LOWER(?)",
            (google_id, email),
        ).fetchone()

        if user_row:
            new_google_id = user_row["google_id"] or google_id
            new_avatar = user_row["avatar_url"] or picture
            if new_google_id != user_row["google_id"] or new_avatar != user_row["avatar_url"]:
                conn.execute(
                    "UPDATE users SET google_id = ?, avatar_url = ? WHERE id = ?",
                    (new_google_id, new_avatar, user_row["id"]),
                )
                conn.commit()
                user_row = conn.execute(
                    "SELECT * FROM users WHERE id = ?", (user_row["id"],)
                ).fetchone()
            status = 200
        else:
            unique_username = _build_unique_username(conn, name, email)
            # Random unguessable hash preserves NOT NULL schema constraint without allowing blank-password login
            random_hash = generate_password_hash(secrets.token_urlsafe(32))
            plan, max_birthdays, is_paid, plan_expires_at = _get_initial_plan_defaults()
            cursor = conn.execute(
                """
                INSERT INTO users (
                    username, email, password_hash, reminders_sent, is_paid,
                    plan, max_birthdays, plan_expires_at, google_id, avatar_url, auth_provider
                )
                VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 'google')
                """,
                (
                    unique_username,
                    email,
                    random_hash,
                    is_paid,
                    plan,
                    max_birthdays,
                    plan_expires_at,
                    google_id,
                    picture,
                ),
            )
            conn.commit()
            user_row = conn.execute(
                "SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)
            ).fetchone()
            status = 201
    except sqlite3.IntegrityError:
        return {"error": "Unable to link Google account. Please try again."}, 409
    finally:
        conn.close()

    token = create_access_token(user_row["id"])
    return {"token": token, "user": serialize_user(user_row)}, status


def get_user_by_token(token):
    """Resolve the current user from a JWT bearer token. Returns (response_dict, status_code)."""
    if not token:
        return {"error": "Missing authorization token."}, 401

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        return {"error": "Invalid or expired token."}, 401

    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        return {"error": "Invalid token payload."}, 401

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    finally:
        conn.close()

    if not user_row:
        return {"error": "User not found."}, 401

    return {"user": serialize_user(user_row)}, 200
