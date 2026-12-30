"""Authentication API routes (/api/auth/*)."""

from flask import Blueprint, jsonify, request
from auth_service import (
    authenticate_google_user,
    extract_bearer_token,
    get_user_by_token,
    login_user,
    signup_user,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/signup", methods=["POST"])
def signup():
    """Register a new user account and return { token, user }."""
    data = request.get_json(silent=True) or {}
    payload, status = signup_user(
        data.get("username"),
        data.get("email"),
        data.get("password"),
    )
    return jsonify(payload), status


@auth_bp.route("/login", methods=["POST"])
def login():
    """Log in using username or email plus password."""
    data = request.get_json(silent=True) or {}
    identifier = data.get("identifier") or data.get("username") or data.get("email")
    payload, status = login_user(identifier, data.get("password"))
    return jsonify(payload), status


@auth_bp.route("/google", methods=["POST"])
def google_login():
    """Authenticate using a Google OAuth 2.0 ID token credential."""
    data = request.get_json(silent=True) or {}
    payload, status = authenticate_google_user(data.get("credential"))
    return jsonify(payload), status


@auth_bp.route("/me", methods=["GET"])
def me():
    """Return the authenticated user's profile from the Bearer token."""
    token = extract_bearer_token(request.headers.get("Authorization"))
    payload, status = get_user_by_token(token)
    return jsonify(payload), status
