"""Pricing, demo checkout stub, and billing summary API routes."""

from flask import Blueprint, jsonify, request
from auth_service import require_authenticated_user
from payment_service import get_billing_summary, get_plans, upgrade_user_plan

payment_bp = Blueprint("payment", __name__)


@payment_bp.route("/api/plans", methods=["GET"])
def list_plans():
    """Return the available yearly pricing plans (public)."""
    return jsonify({"plans": get_plans()}), 200


@payment_bp.route("/api/payment/select-plan", methods=["POST"])
def select_plan():
    """JWT-protected dev/demo stub to switch the authenticated user's plan."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    payload, status = upgrade_user_plan(user["id"], data.get("plan_id"))
    return jsonify(payload), status


@payment_bp.route("/api/billing", methods=["GET"])
def billing_overview():
    """JWT-protected endpoint returning plan usage, billing profile, and history."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    payload, status = get_billing_summary(user["id"])
    return jsonify(payload), status
