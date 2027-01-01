"""Plan definitions, demo/stub plan upgrade logic, and billing history."""

from datetime import datetime, timezone
from auth_service import build_plan_expiry_iso, enforce_plan_expiration, serialize_user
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


def _generate_invoice_id(conn):
    """Generate a sequential invoice ID such as INV-2027-0001."""
    year = datetime.now(timezone.utc).year
    next_seq = conn.execute(
        "SELECT COALESCE(MAX(id), 0) + 1 FROM payments"
    ).fetchone()[0]
    candidate = f"INV-{year}-{next_seq:04d}"
    while conn.execute(
        "SELECT 1 FROM payments WHERE invoice_id = ?", (candidate,)
    ).fetchone():
        next_seq += 1
        candidate = f"INV-{year}-{next_seq:04d}"
    return candidate


def _serialize_payment(row):
    """Serialize a payments SQLite row into a JSON-safe dict."""
    return {
        "id": row["id"],
        "invoice_id": row["invoice_id"],
        "plan_id": row["plan_id"],
        "plan_name": row["plan_name"],
        "amount_usd": float(row["amount_usd"] or 0),
        "currency": row["currency"] or "USD",
        "payment_method": row["payment_method"] or "Demo / Test",
        "status": row["status"] or "PAID",
        "period_start": row["period_start"],
        "period_end": row["period_end"],
        "created_at": row["created_at"],
    }


def upgrade_user_plan(user_id, plan_id):
    """Demo/stub helper to switch a user's plan and record a payment invoice.

    Replace with verified Razorpay/Stripe webhook or signature checks before production.
    Returns (response_dict, status_code).
    """
    normalized = (plan_id or "").strip().lower()
    plan = PLANS_BY_ID.get(normalized)
    if not plan:
        return {"error": "Invalid plan selected."}, 400

    is_paid = 0 if normalized == "free" else 1
    max_birthdays = plan["max_birthdays"]
    period_start = build_plan_expiry_iso(0)
    period_end = build_plan_expiry_iso(365)
    user_expires_at = None if normalized == "free" else period_end
    payment_method = "Free Tier" if normalized == "free" else "Demo / Test"
    plan_name = f"{plan['name']} Plan"
    amount_usd = float(plan["price_usd"])
    currency = plan.get("currency", "USD")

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
            (normalized, max_birthdays, is_paid, user_expires_at, user_id),
        )

        invoice_id = _generate_invoice_id(conn)
        cursor = conn.execute(
            """
            INSERT INTO payments (
                user_id, invoice_id, plan_id, plan_name, amount_usd,
                currency, payment_method, status, period_start, period_end, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID', ?, ?, ?)
            """,
            (
                user_id,
                invoice_id,
                normalized,
                plan_name,
                amount_usd,
                currency,
                payment_method,
                period_start,
                period_end,
                period_start,
            ),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        payment_row = conn.execute(
            "SELECT * FROM payments WHERE id = ?", (cursor.lastrowid,)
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
        "payment": _serialize_payment(payment_row),
        "demo_mode": True,
    }, 200


def get_billing_summary(user_id):
    """Return active plan usage, billing account info, and payment invoice history."""
    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"error": "User not found."}, 404

        user_row = enforce_plan_expiration(conn, user_row)
        used_birthdays = conn.execute(
            "SELECT COUNT(*) AS cnt FROM birthdays WHERE user_id = ?", (user_id,)
        ).fetchone()["cnt"]

        payment_rows = conn.execute(
            """
            SELECT * FROM payments
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            """,
            (user_id,),
        ).fetchall()
    finally:
        conn.close()

    safe_user = serialize_user(user_row, used_birthdays=used_birthdays)
    plan_id = safe_user["plan"]
    plan_cfg = PLANS_BY_ID.get(plan_id, PLANS_BY_ID["free"])
    history = [_serialize_payment(r) for r in payment_rows]

    default_method = (
        history[0]["payment_method"]
        if history
        else ("Free Tier" if plan_id == "free" else "Demo / Test Mode")
    )

    return {
        "current_plan": {
            "plan": plan_id,
            "plan_name": f"{plan_cfg['name']} Plan",
            "price_usd": plan_cfg["price_usd"],
            "max_birthdays": safe_user["max_birthdays"],
            "plan_expires_at": safe_user["plan_expires_at"],
            "used_birthdays": safe_user["used_birthdays"],
        },
        "used_birthdays": safe_user["used_birthdays"],
        "billing_account": {
            "username": safe_user["username"],
            "email": safe_user["email"],
            "default_method": default_method,
        },
        "history": history,
    }, 200
