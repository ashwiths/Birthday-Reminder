"""Plan definitions and demo/stub plan upgrade logic."""

from auth_service import build_plan_expiry_iso, serialize_user
from config import Config
from database import get_db_connection

_FREE_LIMIT = Config.FREE_LIMIT
_FREE_FEATURE_LABEL = (
    "Up to 1 birthday reminder"
    if _FREE_LIMIT == 1
    else f"Up to {_FREE_LIMIT} birthday reminders"
)

PLANS = [
    {
        "id": "free",
        "name": "Free",
        "price_usd": 0,
        "currency": "USD",
        "billing_period": "year",
        "max_birthdays": _FREE_LIMIT,
        "is_popular": False,
        "tagline": "Start remembering the people who matter most.",
        "features": [
            _FREE_FEATURE_LABEL,
            "Email & WhatsApp alert options",
        ],
        "cta_label": "Get Started",
    },
    {
        "id": "basic",
        "name": "Basic",
        "price_usd": 1,
        "currency": "USD",
        "billing_period": "year",
        "max_birthdays": 10,
        "is_popular": False,
        "tagline": "Room for family, best friends, and coworkers.",
        "features": [
            "Up to 10 birthday reminders",
            "Email & WhatsApp alert options",
            "Yearly auto-repeat reminders",
        ],
        "cta_label": "Choose Basic",
    },
    {
        "id": "unlimited",
        "name": "Unlimited",
        "price_usd": 3,
        "currency": "USD",
        "billing_period": "year",
        "max_birthdays": -1,
        "is_popular": True,
        "tagline": "Never run out of slots — celebrate everyone.",
        "features": [
            "Unlimited birthday reminders",
            "Email & WhatsApp alert options",
            "Yearly auto-repeat + priority alerts",
        ],
        "cta_label": "Go Unlimited",
    },
]

PLANS_BY_ID = {plan["id"]: plan for plan in PLANS}


def get_plans():
    """Return all available yearly subscription plans."""
    return list(PLANS)


def upgrade_user_plan(user_id, plan_id):
    """Demo/stub helper to switch a user's plan without live gateway capture.

    Replace with verified Razorpay/Stripe webhook or signature checks before production.
    Returns (response_dict, status_code).
    """
    normalized = (plan_id or "").strip().lower()
    plan = PLANS_BY_ID.get(normalized)
    if not plan:
        return {"error": "Invalid plan selected."}, 400

    is_paid = 0 if normalized == "free" else 1
    max_birthdays = plan["max_birthdays"]
    expires_at = None if normalized == "free" else build_plan_expiry_iso(365)

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"error": "User not found."}, 404

        conn.execute(
            """
            UPDATE users
            SET plan = ?, max_birthdays = ?, is_paid = ?, plan_expires_at = ?
            WHERE id = ?
            """,
            (normalized, max_birthdays, is_paid, expires_at, user_id),
        )
        conn.commit()
        updated_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    finally:
        conn.close()

    message = (
        "Switched to Free plan."
        if normalized == "free"
        else f"Upgraded to {plan['name']} — Valid for 1 year!"
    )

    return {
        "message": message,
        "plan": plan,
        "user": serialize_user(updated_row),
        "demo_mode": True,
    }, 200
