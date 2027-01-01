"""SQLite database connection, schema initialization, and safe column migrations."""

import sqlite3
from pathlib import Path
from config import Config


def get_db_connection():
    """Create and return a SQLite connection with foreign keys and dict-like rows."""
    db_path = Path(Config.DATABASE_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _ensure_column(conn, table_name, column_name, definition):
    """Add a column to an existing SQLite table if it is missing."""
    existing = {
        row["name"]
        for row in conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    }
    if column_name not in existing:
        conn.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")


def init_db():
    """Initialize all SQLite tables, indexes, and safe schema migrations."""
    conn = get_db_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                google_id TEXT UNIQUE DEFAULT NULL,
                avatar_url TEXT DEFAULT '',
                auth_provider TEXT DEFAULT 'local',
                plan TEXT DEFAULT 'free',
                max_birthdays INTEGER DEFAULT 1,
                reminders_sent INTEGER DEFAULT 0,
                is_paid BOOLEAN DEFAULT 0,
                plan_expires_at TIMESTAMP DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        # Safe migrations for pre-existing users tables
        _ensure_column(conn, "users", "google_id", "TEXT DEFAULT NULL")
        _ensure_column(conn, "users", "avatar_url", "TEXT DEFAULT ''")
        _ensure_column(conn, "users", "auth_provider", "TEXT DEFAULT 'local'")
        _ensure_column(conn, "users", "plan", "TEXT DEFAULT 'free'")
        _ensure_column(conn, "users", "max_birthdays", "INTEGER DEFAULT 1")
        _ensure_column(conn, "users", "plan_expires_at", "TIMESTAMP DEFAULT NULL")
        conn.execute(
            """
            UPDATE users
            SET max_birthdays = ?
            WHERE (plan IS NULL OR plan = 'free') AND max_birthdays != ?
            """,
            (Config.FREE_LIMIT, Config.FREE_LIMIT),
        )
        conn.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
            ON users(google_id)
            WHERE google_id IS NOT NULL
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS birthdays (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                friend_name TEXT NOT NULL,
                birth_month INTEGER NOT NULL CHECK (birth_month BETWEEN 1 AND 12),
                birth_day INTEGER NOT NULL CHECK (birth_day BETWEEN 1 AND 31),
                relationship TEXT DEFAULT 'Best Friend',
                message TEXT DEFAULT '',
                timing TEXT DEFAULT 'on_day',
                repeat_yearly BOOLEAN DEFAULT 1,
                channel TEXT NOT NULL DEFAULT 'email',
                recipient_email TEXT DEFAULT '',
                recipient_whatsapp TEXT DEFAULT '',
                last_sent_year INTEGER DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        _ensure_column(conn, "birthdays", "updated_at", "TIMESTAMP DEFAULT NULL")
        conn.execute(
            """
            UPDATE birthdays
            SET updated_at = COALESCE(updated_at, created_at)
            WHERE updated_at IS NULL
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_birthdays_user_id
            ON birthdays(user_id)
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_birthdays_month_day
            ON birthdays(birth_month, birth_day)
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS payments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                invoice_id TEXT UNIQUE NOT NULL,
                plan_id TEXT NOT NULL,
                plan_name TEXT NOT NULL,
                amount_usd REAL NOT NULL DEFAULT 0,
                currency TEXT DEFAULT 'USD',
                payment_method TEXT DEFAULT 'Demo / Test',
                status TEXT DEFAULT 'PAID',
                period_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                period_end TIMESTAMP DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_payments_user_id
            ON payments(user_id)
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS reminder_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                birthday_id INTEGER NOT NULL,
                channel TEXT NOT NULL,
                recipient TEXT NOT NULL DEFAULT '',
                scheduled_for TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'dry_run',
                message_preview TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (birthday_id) REFERENCES birthdays(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_reminder_logs_user_id
            ON reminder_logs(user_id)
            """
        )
        conn.commit()
    finally:
        conn.close()


def get_db_health():
    """Verify SQLite connectivity and return aggregate table counts (no PII)."""
    conn = get_db_connection()
    try:
        conn.execute("SELECT 1").fetchone()
        tables = {}
        for table_name in ("users", "birthdays", "payments", "reminder_logs"):
            tables[table_name] = int(
                conn.execute(f"SELECT COUNT(*) FROM {table_name}").fetchone()[0]
            )
        return {"connected": True, "tables": tables}
    finally:
        conn.close()
