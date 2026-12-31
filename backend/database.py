"""SQLite database connection, schema initialization, and safe column migrations."""

import sqlite3
from pathlib import Path
from config import Config


def get_db_connection():
    """Create and return a SQLite connection with dict-like Row access."""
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
    """Initialize required SQLite tables and apply safe schema migrations."""
    conn = get_db_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                reminders_sent INTEGER DEFAULT 0,
                is_paid BOOLEAN DEFAULT 0,
                plan TEXT DEFAULT 'free',
                max_birthdays INTEGER DEFAULT 1,
                plan_expires_at TIMESTAMP DEFAULT NULL,
                google_id TEXT UNIQUE DEFAULT NULL,
                avatar_url TEXT DEFAULT '',
                auth_provider TEXT DEFAULT 'local',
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
        # Sync existing free-plan accounts to the current free limit (1)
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
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_birthdays_user_id
            ON birthdays(user_id)
            """
        )
        conn.commit()
    finally:
        conn.close()
