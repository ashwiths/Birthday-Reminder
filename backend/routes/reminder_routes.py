"""JWT-protected dry-run reminder inspection and trigger routes (/api/reminders/*)."""

from datetime import date
from flask import Blueprint, jsonify, request
from auth_service import require_authenticated_user
from scheduler import get_due_birthdays, get_reminder_logs, run_dry_run_for_user

reminder_bp = Blueprint("reminders", __name__, url_prefix="/api/reminders")


def _parse_optional_date(raw_value):
    """Parse optional ISO `YYYY-MM-DD` date string, returning (date_obj, err_tuple)."""
    if not raw_value:
        return None, None
    try:
        return date.fromisoformat(str(raw_value).strip()), None
    except ValueError:
        return None, ({"error": "Invalid date format. Use YYYY-MM-DD."}, 400)


@reminder_bp.route("/due-today", methods=["GET"])
def due_today():
    """Return the authenticated user's birthday reminders due today (or `?date=`)."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    target_date, date_err = _parse_optional_date(request.args.get("date"))
    if date_err:
        return jsonify(date_err[0]), date_err[1]

    payload, status = get_due_birthdays(user["id"], target_date=target_date)
    return jsonify(payload), status


@reminder_bp.route("/logs", methods=["GET"])
def list_logs():
    """Return dry-run and delivery logs for the authenticated user."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    limit = request.args.get("limit", default=50, type=int)
    payload, status = get_reminder_logs(user["id"], limit=limit)
    return jsonify(payload), status


@reminder_bp.route("/dry-run", methods=["POST"])
def trigger_dry_run():
    """Run today's dry-run birthday check for the authenticated user and log previews."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    target_date, date_err = _parse_optional_date(data.get("date"))
    if date_err:
        return jsonify(date_err[0]), date_err[1]

    payload, status = run_dry_run_for_user(user["id"], target_date=target_date)
    return jsonify(payload), status
