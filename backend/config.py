"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    """Base configuration class."""

    SECRET_KEY = os.getenv(
        "SECRET_KEY", "dev-secret-key-change-me-in-production-32bytes"
    )
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "168"))
    DEBUG = os.getenv("FLASK_DEBUG", "True").lower() in ("true", "1", "yes")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # Freemium settings
    FREE_LIMIT = int(os.getenv("FREE_LIMIT", "1"))
    TESTING_UNLIMITED_PLAN = os.getenv("TESTING_UNLIMITED_PLAN", "True").lower() in (
        "true",
        "1",
        "yes",
    )

    # Database (PostgreSQL via DATABASE_URL / Vercel Neon POSTGRES_URL, SQLite locally)
    DATABASE_URL = (
        os.getenv("DATABASE_URL")
        or os.getenv("POSTGRES_URL")
        or os.getenv("POSTGRES_URL_NON_POOLING")
        or os.getenv("NEON_DATABASE_URL")
        or ""
    ).strip().strip('"').strip("'")
    _db_path = Path(os.getenv("DATABASE_PATH", "instance/birthday.db"))
    DATABASE_PATH = str(_db_path if _db_path.is_absolute() else BASE_DIR / _db_path)

    # Scheduled Cron Protection (Vercel / external cron jobs)
    CRON_SECRET = os.getenv("CRON_SECRET", "").strip()

    # Scheduler window (Asia/Kolkata IST)
    REMINDER_WINDOW_START_HOUR = int(os.getenv("REMINDER_WINDOW_START_HOUR", "0"))
    REMINDER_WINDOW_END_HOUR = int(os.getenv("REMINDER_WINDOW_END_HOUR", "6"))
    REMINDER_CHECK_INTERVAL_MIN = int(os.getenv("REMINDER_CHECK_INTERVAL_MIN", "15"))
    REMINDER_SEND_HOUR = REMINDER_WINDOW_START_HOUR
    REMINDER_SEND_MINUTE = 0
    SCHEDULER_HOUR = REMINDER_WINDOW_START_HOUR
    SCHEDULER_MINUTE = 0

    # Gmail SMTP
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
    SMTP_EMAIL = os.getenv("SMTP_EMAIL") or os.getenv("GMAIL_EMAIL", "")
    SMTP_APP_PASSWORD = (
        os.getenv("SMTP_APP_PASSWORD") or os.getenv("GMAIL_APP_PASSWORD", "")
    )
    GMAIL_EMAIL = SMTP_EMAIL
    GMAIL_APP_PASSWORD = SMTP_APP_PASSWORD

    # WhatsApp (Meta Cloud API)
    WHATSAPP_PROVIDER = os.getenv("WHATSAPP_PROVIDER", "meta")
    WHATSAPP_ENABLED = os.getenv("WHATSAPP_ENABLED", "true").lower() in (
        "true",
        "1",
        "yes",
    )
    TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_WHATSAPP_NUMBER = os.getenv("TWILIO_WHATSAPP_NUMBER", "")
    META_WHATSAPP_TOKEN = os.getenv("META_WHATSAPP_TOKEN", "")
    META_PHONE_NUMBER_ID = os.getenv("META_PHONE_NUMBER_ID", "")
    META_GRAPH_VERSION = os.getenv("META_GRAPH_VERSION", "v25.0")
    META_TEMPLATE_NAME = os.getenv("META_TEMPLATE_NAME", "hello_world")
    META_TEMPLATE_LANG = os.getenv("META_TEMPLATE_LANG", "en_US")

    # Razorpay
    RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
    RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")

    # Google OAuth 2.0
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
