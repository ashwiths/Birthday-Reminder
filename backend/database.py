"""Dual-mode database layer: PostgreSQL (when DATABASE_URL is set) or local SQLite."""

import os
import sqlite3
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from config import Config

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:  # pragma: no cover - optional when running SQLite-only locally
    psycopg2 = None
    RealDictCursor = None

DB_INTEGRITY_ERRORS = (
    (sqlite3.IntegrityError, psycopg2.IntegrityError)
    if psycopg2 is not None
    else (sqlite3.IntegrityError,)
)


def _normalize_postgres_url(raw_url):
    """Normalize `postgres://` prefix, strip `channel_binding`, and keep `sslmode=require`."""
    url = (raw_url or "").strip()
    if not url:
        return ""
    if url.startswith("postgres://"):
        url = f"postgresql://{url[len('postgres://'):]}"
    if not url.startswith("postgresql://"):
        return url

    parts = urlsplit(url)
    query_pairs = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if k.lower() != "channel_binding"
    ]
    is_local = parts.hostname in ("localhost", "127.0.0.1")
    has_sslmode = any(k.lower() == "sslmode" for k, _ in query_pairs)
    if not has_sslmode and not is_local:
        query_pairs.append(("sslmode", "require"))

    return urlunsplit(
        (parts.scheme, parts.netloc, parts.path, urlencode(query_pairs), parts.fragment)
    )


def is_postgres():
    """Return True when DATABASE_URL points to a PostgreSQL database."""
    url = _normalize_postgres_url(Config.DATABASE_URL)
    return url.startswith("postgresql://")


def _translate_placeholders(sql):
    """Convert SQLite `?` parameter markers to psycopg2 `%s` outside single quotes."""
    out = []
    in_single = False
    i = 0
    length = len(sql)
    while i < length:
        ch = sql[i]
        if ch == "'":
            out.append(ch)
            if in_single and i + 1 < length and sql[i + 1] == "'":
                out.append("'")
                i += 2
                continue
            in_single = not in_single
        elif ch == "?" and not in_single:
            out.append("%s")
        else:
            out.append(ch)
        i += 1
    return "".join(out)


class _DualRow:
    """Dict- and index-accessible row wrapper unifying sqlite3.Row and RealDictRow."""

    __slots__ = ("_data", "_values")

    def __init__(self, row):
        if isinstance(row, dict):
            self._data = row
            self._values = tuple(row.values())
        else:
            self._data = dict(row)
            self._values = tuple(row)

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return self._data[key]

    def __contains__(self, key):
        return key in self._data

    def get(self, key, default=None):
        return self._data.get(key, default)

    def keys(self):
        return self._data.keys()


class _DualCursor:
    """Cursor wrapper exposing consistent fetchone(), fetchall(), rowcount, and lastrowid."""

    def __init__(self, raw_cursor, lastrowid=None):
        self._cursor = raw_cursor
        self._lastrowid = lastrowid if lastrowid is not None else getattr(raw_cursor, "lastrowid", None)

    @property
    def lastrowid(self):
        return self._lastrowid

    @property
    def rowcount(self):
        return self._cursor.rowcount

    def fetchone(self):
        row = self._cursor.fetchone()
        return _DualRow(row) if row is not None else None

    def fetchall(self):
        return [_DualRow(r) for r in self._cursor.fetchall()]


class _DualConnection:
    """Connection wrapper unifying SQLite and PostgreSQL execution semantics."""

    def __init__(self, raw_conn, dialect):
        self._conn = raw_conn
        self.dialect = dialect

    def execute(self, sql, params=()):
        if self.dialect == "postgres":
            pg_sql = _translate_placeholders(sql)
            cur = self._conn.cursor(cursor_factory=RealDictCursor)
            cur.execute(pg_sql, params or ())
            return _DualCursor(cur)
        cur = self._conn.execute(sql, params or ())
        return _DualCursor(cur)

    def insert_returning_id(self, sql, params=()):
        """Execute an INSERT and return the newly created primary key `id`."""
        if self.dialect == "postgres":
            pg_sql = _translate_placeholders(sql).rstrip().rstrip(";")
            if "RETURNING" not in pg_sql.upper():
                pg_sql = f"{pg_sql} RETURNING id"
            cur = self._conn.cursor(cursor_factory=RealDictCursor)
            cur.execute(pg_sql, params or ())
            row = cur.fetchone()
            return row["id"] if row else None
        cur = self._conn.execute(sql, params or ())
        return cur.lastrowid

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()

    def close(self):
        self._conn.close()


def get_db_connection():
    """Create and return a PostgreSQL connection (if DATABASE_URL is set) or SQLite connection."""
    if is_postgres():
        if psycopg2 is None:
            raise RuntimeError(
                "DATABASE_URL is set to PostgreSQL, but psycopg2-binary is not installed."
            )
        pg_url = _normalize_postgres_url(Config.DATABASE_URL)
        raw_conn = psycopg2.connect(pg_url, connect_timeout=10)
        return _DualConnection(raw_conn, "postgres")

    if os.environ.get("VERCEL") == "1" or os.environ.get("VERCEL_ENV"):
        raise RuntimeError(
            "DATABASE_URL (or POSTGRES_URL) is not set in Vercel Environment Variables. "
            "SQLite cannot persist on Vercel's read-only /var/task filesystem."
        )

    db_path = Path(Config.DATABASE_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    raw_conn = sqlite3.connect(db_path)
    raw_conn.row_factory = sqlite3.Row
    raw_conn.execute("PRAGMA foreign_keys = ON")
    return _DualConnection(raw_conn, "sqlite")


def _ensure_column(conn, table_name, column_name, definition):
    """Add a column to an existing SQLite table if it is missing."""
    existing = {
        row["name"]
        for row in conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    }
    if column_name not in existing:
        conn.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")


def _init_postgres_schema(conn):
    """Create tables, columns, and indexes cleanly on PostgreSQL."""
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            google_id TEXT UNIQUE DEFAULT NULL,
            avatar_url TEXT DEFAULT '',
            auth_provider TEXT DEFAULT 'local',
            plan TEXT DEFAULT 'free',
            max_birthdays INTEGER DEFAULT 1,
            reminders_sent INTEGER DEFAULT 0,
            is_paid BOOLEAN DEFAULT FALSE,
            plan_expires_at TIMESTAMP DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT DEFAULT NULL")
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT ''")
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'local'")
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free'")
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS max_birthdays INTEGER DEFAULT 1")
    conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMP DEFAULT NULL")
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
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            friend_name TEXT NOT NULL,
            birth_month INTEGER NOT NULL CHECK (birth_month BETWEEN 1 AND 12),
            birth_day INTEGER NOT NULL CHECK (birth_day BETWEEN 1 AND 31),
            relationship TEXT DEFAULT 'Best Friend',
            message TEXT DEFAULT '',
            timing TEXT DEFAULT 'on_day',
            repeat_yearly BOOLEAN DEFAULT TRUE,
            channel TEXT NOT NULL DEFAULT 'email',
            recipient_email TEXT DEFAULT '',
            recipient_whatsapp TEXT DEFAULT '',
            last_sent_year INTEGER DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute(
        "ALTER TABLE birthdays ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_birthdays_user_id ON birthdays(user_id)"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_birthdays_month_day ON birthdays(birth_month, birth_day)"
    )

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS payments (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            invoice_id TEXT UNIQUE NOT NULL,
            plan_id TEXT NOT NULL,
            plan_name TEXT NOT NULL,
            amount_usd REAL NOT NULL DEFAULT 0,
            currency TEXT DEFAULT 'USD',
            payment_method TEXT DEFAULT 'Demo / Test',
            status TEXT DEFAULT 'PAID',
            period_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            period_end TIMESTAMP DEFAULT NULL,
            razorpay_order_id TEXT DEFAULT '',
            razorpay_payment_id TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute(
        "ALTER TABLE payments ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT DEFAULT ''"
    )
    conn.execute(
        "ALTER TABLE payments ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT DEFAULT ''"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id)"
    )

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS reminder_logs (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            birthday_id INTEGER DEFAULT NULL REFERENCES birthdays(id) ON DELETE CASCADE,
            channel TEXT NOT NULL,
            recipient TEXT NOT NULL DEFAULT '',
            scheduled_for TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'dry_run',
            message_preview TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_reminder_logs_user_id ON reminder_logs(user_id)"
    )

    conn.execute(
        """
        UPDATE users
        SET max_birthdays = ?
        WHERE (plan IS NULL OR plan = 'free') AND max_birthdays != ?
        """,
        (Config.FREE_LIMIT, Config.FREE_LIMIT),
    )


def _init_sqlite_schema(conn):
    """Create tables, safe ALTER migrations, and indexes cleanly on local SQLite."""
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
        "CREATE INDEX IF NOT EXISTS idx_birthdays_user_id ON birthdays(user_id)"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_birthdays_month_day ON birthdays(birth_month, birth_day)"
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
            razorpay_order_id TEXT DEFAULT '',
            razorpay_payment_id TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )
    _ensure_column(conn, "payments", "razorpay_order_id", "TEXT DEFAULT ''")
    _ensure_column(conn, "payments", "razorpay_payment_id", "TEXT DEFAULT ''")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id)"
    )

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS reminder_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            birthday_id INTEGER DEFAULT NULL,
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
    rl_cols = conn.execute("PRAGMA table_info(reminder_logs)").fetchall()
    bday_col = next((c for c in rl_cols if c["name"] == "birthday_id"), None)
    if bday_col and bday_col["notnull"]:
        conn.execute("PRAGMA foreign_keys = OFF")
        conn.execute("ALTER TABLE reminder_logs RENAME TO _reminder_logs_old")
        conn.execute(
            """
            CREATE TABLE reminder_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                birthday_id INTEGER DEFAULT NULL,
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
            INSERT INTO reminder_logs (
                id, user_id, birthday_id, channel, recipient,
                scheduled_for, status, message_preview, created_at
            )
            SELECT id, user_id, birthday_id, channel, recipient,
                   scheduled_for, status, message_preview, created_at
            FROM _reminder_logs_old
            """
        )
        conn.execute("DROP TABLE _reminder_logs_old")
        conn.execute("PRAGMA foreign_keys = ON")

    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_reminder_logs_user_id ON reminder_logs(user_id)"
    )


def init_db():
    """Initialize all tables, indexes, and migrations for the active DB backend."""
    conn = get_db_connection()
    try:
        if conn.dialect == "postgres":
            _init_postgres_schema(conn)
        else:
            _init_sqlite_schema(conn)
        conn.commit()
    finally:
        conn.close()


def get_db_health():
    """Verify database connectivity and return aggregate table counts (no PII)."""
    conn = get_db_connection()
    try:
        conn.execute("SELECT 1").fetchone()
        tables = {}
        for table_name in ("users", "birthdays", "payments", "reminder_logs"):
            tables[table_name] = int(
                conn.execute(f"SELECT COUNT(*) FROM {table_name}").fetchone()[0]
            )
        return {
            "connected": True,
            "engine": "postgresql" if conn.dialect == "postgres" else "sqlite",
            "tables": tables,
        }
    finally:
        conn.close()
