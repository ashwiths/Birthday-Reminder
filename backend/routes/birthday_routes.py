"""JWT-protected birthday reminder CRUD routes (/api/birthdays)."""

from flask import Blueprint, jsonify, request
from auth_service import extract_bearer_token, get_user_by_token
from birthday_service import create_birthday, delete_birthday, get_user_birthdays

birthday_bp = Blueprint("birthdays", __name__, url_prefix="/api/birthdays")


def _require_auth():
    token = extract_bearer_token(request.headers.get("Authorization"))
    return get_user_by_token(token)


@birthday_bp.route("", methods=["GET"])
def list_birthdays():
    """Return all saved birthdays for the logged-in user."""
    auth_payload, auth_status = _require_auth()
    if auth_status != 200:
        return jsonify(auth_payload), auth_status

    payload, status = get_user_birthdays(auth_payload["user"]["id"])
    return jsonify(payload), status


@birthday_bp.route("", methods=["POST"])
def add_birthday():
    """Create a new birthday reminder for the logged-in user."""
    auth_payload, auth_status = _require_auth()
    if auth_status != 200:
        return jsonify(auth_payload), auth_status

    data = request.get_json(silent=True) or {}
    payload, status = create_birthday(auth_payload["user"]["id"], data)
    return jsonify(payload), status


@birthday_bp.route("/<int:birthday_id>", methods=["DELETE"])
def remove_birthday(birthday_id):
    """Delete a birthday reminder owned by the logged-in user."""
    auth_payload, auth_status = _require_auth()
    if auth_status != 200:
        return jsonify(auth_payload), auth_status

    payload, status = delete_birthday(auth_payload["user"]["id"], birthday_id)
    return jsonify(payload), status
