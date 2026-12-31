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

    # Database
    _db_path = Path(os.getenv("DATABASE_PATH", "instance/birthday.db"))
    DATABASE_PATH = str(_db_path if _db_path.is_absolute() else BASE_DIR / _db_path)

    # Scheduler
    SCHEDULER_HOUR = int(os.getenv("SCHEDULER_HOUR", "9"))
    SCHEDULER_MINUTE = int(os.getenv("SCHEDULER_MINUTE", "0"))

    # Gmail SMTP
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    GMAIL_EMAIL = os.getenv("GMAIL_EMAIL", "")
    GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")

    # WhatsApp (Twilio / Meta Cloud API)
    WHATSAPP_PROVIDER = os.getenv("WHATSAPP_PROVIDER", "twilio")
    TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_WHATSAPP_NUMBER = os.getenv("TWILIO_WHATSAPP_NUMBER", "")
    META_WHATSAPP_TOKEN = os.getenv("META_WHATSAPP_TOKEN", "")
    META_PHONE_NUMBER_ID = os.getenv("META_PHONE_NUMBER_ID", "")

    # Razorpay
    RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
    RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")

    # Google OAuth 2.0
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
