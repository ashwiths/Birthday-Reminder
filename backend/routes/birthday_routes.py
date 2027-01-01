"""JWT-protected birthday reminder CRUD routes (/api/birthdays)."""

from flask import Blueprint, jsonify, request
from auth_service import require_authenticated_user
from birthday_service import (
    create_birthday,
    delete_birthday,
    get_birthday_by_id,
    get_user_birthdays,
    update_birthday,
)

birthday_bp = Blueprint("birthdays", __name__, url_prefix="/api/birthdays")


@birthday_bp.route("", methods=["GET"])
def list_birthdays():
    """Return all saved birthdays for the logged-in user, sorted by upcoming date."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    payload, status = get_user_birthdays(user["id"])
    return jsonify(payload), status


@birthday_bp.route("/<int:birthday_id>", methods=["GET"])
def read_birthday(birthday_id):
    """Fetch a single saved birthday owned by the logged-in user."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    payload, status = get_birthday_by_id(user["id"], birthday_id)
    return jsonify(payload), status


@birthday_bp.route("", methods=["POST"])
def add_birthday():
    """Create a new birthday reminder for the logged-in user."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    payload, status = create_birthday(user["id"], data)
    return jsonify(payload), status


@birthday_bp.route("/<int:birthday_id>", methods=["PUT"])
def edit_birthday(birthday_id):
    """Update an existing birthday reminder owned by the logged-in user."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    payload, status = update_birthday(user["id"], birthday_id, data)
    return jsonify(payload), status


@birthday_bp.route("/<int:birthday_id>", methods=["DELETE"])
def remove_birthday(birthday_id):
    """Delete a birthday reminder owned by the logged-in user."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    payload, status = delete_birthday(user["id"], birthday_id)
    return jsonify(payload), status
