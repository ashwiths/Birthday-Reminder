"""Pricing, Razorpay Checkout order/verify, and billing summary API routes."""

from flask import Blueprint, jsonify, request
from auth_service import require_authenticated_user
from payment_service import (
    create_razorpay_order,
    get_billing_summary,
    get_plans,
    upgrade_user_plan,
    verify_and_activate_plan,
)

payment_bp = Blueprint("payment", __name__)


@payment_bp.route("/api/plans", methods=["GET"])
def list_plans():
    """Return the available yearly pricing plans (public)."""
    return jsonify({"plans": get_plans()}), 200


@payment_bp.route("/api/payment/create-order", methods=["POST"])
def create_order():
    """JWT-protected Razorpay order creation endpoint for paid plans."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    payload, status = create_razorpay_order(user["id"], data.get("plan_id"))
    return jsonify(payload), status


@payment_bp.route("/api/payment/verify", methods=["POST"])
def verify_payment():
    """JWT-protected Razorpay HMAC-SHA256 verification and plan activation endpoint."""
    user, err = require_authenticated_user(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    payload, status = verify_and_activate_plan(
        user_id=user["id"],
        plan_id=data.get("plan_id"),
        razorpay_order_id=data.get("razorpay_order_id"),
        razorpay_payment_id=data.get("razorpay_payment_id"),
        razorpay_signature=data.get("razorpay_signature"),
    )
    return jsonify(payload), status


@payment_bp.route("/api/payment/select-plan", methods=["POST"])
def select_plan():
    """Switch the authenticated user back to the Free tier (paid plans use Razorpay)."""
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
