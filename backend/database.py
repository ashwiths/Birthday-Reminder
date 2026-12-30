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
        conn.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
            ON users(google_id)
            WHERE google_id IS NOT NULL
            """
        )
        conn.commit()
    finally:
        conn.close()
