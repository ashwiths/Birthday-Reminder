"""Minimal Flask backend with CORS, auth blueprint, and route stubs."""

from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database import init_db
from routes.auth_routes import auth_bp
from routes.birthday_routes import birthday_bp
from routes.payment_routes import payment_bp
from scheduler import init_scheduler

app = Flask(__name__)
app.config.from_object(Config)

allowed_origins = list(
    dict.fromkeys([Config.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"])
)
CORS(app, origins=allowed_origins)

init_db()
init_scheduler(app)

app.register_blueprint(auth_bp)
app.register_blueprint(birthday_bp)
app.register_blueprint(payment_bp)


@app.route("/")
def index():
    """Root API status endpoint."""
    return jsonify({"app": "Birthday Reminder API", "status": "ok"})


@app.route("/api/health")
def health():
    """Health check endpoint."""
    return jsonify({"status": "ok", "free_limit": app.config["FREE_LIMIT"]})


@app.route("/api/home", methods=["GET"])
def home_stub():
    """Step 2: Home / Dashboard endpoint stub."""
    return jsonify({"message": "Home endpoint placeholder"}), 501


@app.route("/api/date-fix", methods=["GET", "POST"])
def date_fix_stub():
    """Step 3: Date fixing endpoint stub."""
    return jsonify({"message": "Date fix endpoint placeholder"}), 501


@app.route("/api/content", methods=["GET", "POST"])
def content_stub():
    """Step 4: Reminder content endpoint stub."""
    return jsonify({"message": "Content endpoint placeholder"}), 501


@app.route("/api/contact", methods=["GET", "POST"])
def contact_stub():
    """Step 5: Contact (Email / WhatsApp) endpoint stub."""
    return jsonify({"message": "Contact endpoint placeholder"}), 501


@app.route("/api/payment", methods=["GET", "POST"])
def payment_stub():
    """Step 7: Razorpay payment endpoint stub."""
    return jsonify({"message": "Payment endpoint placeholder"}), 501


if __name__ == "__main__":
    app.run(debug=app.config["DEBUG"])
