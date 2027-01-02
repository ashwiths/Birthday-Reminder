"""Flask backend entry point with CORS, dual-mode DB init, JSON errors, and API blueprints."""

import os
import sys

# Ensure sibling backend modules resolve when imported directly by Vercel's Python runtime
_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

from flask import Flask, jsonify  # noqa: E402
from flask_cors import CORS  # noqa: E402
from werkzeug.exceptions import HTTPException  # noqa: E402
from config import Config  # noqa: E402
from database import get_db_health, init_db  # noqa: E402
from routes.auth_routes import auth_bp  # noqa: E402
from routes.birthday_routes import birthday_bp  # noqa: E402
from routes.payment_routes import payment_bp  # noqa: E402
from routes.reminder_routes import reminder_bp  # noqa: E402

IS_VERCEL = os.environ.get("VERCEL") == "1" or bool(os.environ.get("VERCEL_ENV"))

app = Flask(__name__)
app.config.from_object(Config)

env_origins = [
    origin.strip().rstrip("/")
    for origin in (Config.FRONTEND_URL or "").split(",")
    if origin.strip()
]
allowed_origins = list(
    dict.fromkeys(
        env_origins + ["http://localhost:5173", "http://127.0.0.1:5173"]
    )
)
CORS(app, origins=allowed_origins)

_db_initialized = False
_db_init_error = None


def _try_init_db():
    """Initialize DB tables safely without breaking WSGI module import."""
    global _db_initialized, _db_init_error
    try:
        init_db()
        _db_initialized = True
        _db_init_error = None
    except Exception as exc:
        _db_initialized = False
        _db_init_error = f"{type(exc).__name__}: {exc}"
        app.logger.exception("Database initialization failed during startup: %s", exc)


_try_init_db()

# Run APScheduler only locally (never inside Vercel Serverless functions)
if not IS_VERCEL:
    from scheduler import init_scheduler

    init_scheduler(app)

app.register_blueprint(auth_bp)
app.register_blueprint(birthday_bp)
app.register_blueprint(payment_bp)
app.register_blueprint(reminder_bp)


@app.errorhandler(HTTPException)
def handle_http_exception(exc):
    """Return consistent JSON responses for standard HTTP errors (400/401/403/404/405)."""
    return jsonify({"error": exc.description or exc.name}), exc.code


@app.errorhandler(Exception)
def handle_unexpected_error(exc):
    """Return clean JSON 500 error without leaking internal tracebacks."""
    app.logger.exception("Unhandled backend exception: %s", exc)
    return jsonify({"error": "Internal server error."}), 500


@app.route("/")
def index():
    """Root API status endpoint."""
    return jsonify({"ok": True, "service": "ENJOY Birthday Reminder API", "status": "ok"})


@app.route("/api/health")
def health():
    """Database connectivity and aggregate table summary health endpoint (no PII)."""
    if not _db_initialized:
        _try_init_db()
    if not _db_initialized:
        return (
            jsonify(
                {
                    "status": "error",
                    "database": "unavailable",
                    "error": _db_init_error or "Database initialization failed.",
                }
            ),
            503,
        )

    try:
        db_info = get_db_health()
    except Exception as exc:
        app.logger.exception("Database health check failed: %s", exc)
        return (
            jsonify(
                {
                    "status": "error",
                    "database": "unavailable",
                    "error": f"{type(exc).__name__}: {exc}",
                }
            ),
            503,
        )

    return (
        jsonify(
            {
                "status": "ok",
                "database": "connected" if db_info["connected"] else "unavailable",
                "database_engine": db_info.get("engine", "sqlite"),
                "free_limit": app.config["FREE_LIMIT"],
                "testing_unlimited_plan": app.config["TESTING_UNLIMITED_PLAN"],
                "tables": db_info["tables"],
            }
        ),
        200,
    )


if __name__ == "__main__":
    app.run(debug=app.config["DEBUG"])
