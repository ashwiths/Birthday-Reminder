"""Flask backend entry point with CORS, dual-mode DB init, JSON errors, and API blueprints."""

import os
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from config import Config
from database import get_db_health, init_db
from routes.auth_routes import auth_bp
from routes.birthday_routes import birthday_bp
from routes.payment_routes import payment_bp
from routes.reminder_routes import reminder_bp
from scheduler import init_scheduler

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

init_db()

# Run APScheduler only when executing locally (not inside Vercel Serverless functions)
if os.environ.get("VERCEL") != "1":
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
    return jsonify({"app": "Birthday Reminder API", "status": "ok"})


@app.route("/api/health")
def health():
    """Database connectivity and aggregate table summary health endpoint (no PII)."""
    try:
        db_info = get_db_health()
    except Exception as exc:
        app.logger.exception("Database health check failed: %s", exc)
        return jsonify({"status": "error", "database": "unavailable"}), 503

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
