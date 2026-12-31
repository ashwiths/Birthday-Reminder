"""Pricing and demo checkout stub API routes."""

from flask import Blueprint, jsonify, request
from auth_service import extract_bearer_token, get_user_by_token
from payment_service import get_plans, upgrade_user_plan

payment_bp = Blueprint("payment", __name__)


@payment_bp.route("/api/plans", methods=["GET"])
def list_plans():
    """Return the available yearly pricing plans (public)."""
    return jsonify({"plans": get_plans()}), 200


@payment_bp.route("/api/payment/select-plan", methods=["POST"])
def select_plan():
    """JWT-protected dev/demo stub to switch the authenticated user's plan."""
    token = extract_bearer_token(request.headers.get("Authorization"))
    auth_payload, auth_status = get_user_by_token(token)
    if auth_status != 200:
        return jsonify(auth_payload), auth_status

    data = request.get_json(silent=True) or {}
    payload, status = upgrade_user_plan(
        auth_payload["user"]["id"],
        data.get("plan_id"),
    )
    return jsonify(payload), status
