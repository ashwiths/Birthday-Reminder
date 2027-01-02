"""Plan definitions, Razorpay order/verification flow, and billing history."""

from datetime import datetime, timezone
import razorpay
from auth_service import (
    _get_used_birthdays_count,
    build_plan_expiry_iso,
    enforce_plan_expiration,
    format_utc_iso,
    serialize_user,
)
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
        "amount_inr_paise": 0,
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
        "amount_inr_paise": 8500,  # ₹85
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
        "amount_inr_paise": 25500,  # ₹255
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


def _get_razorpay_client():
    """Initialize Razorpay SDK client from config keys, or return 503 JSON error tuple."""
    key_id = (Config.RAZORPAY_KEY_ID or "").strip()
    key_secret = (Config.RAZORPAY_KEY_SECRET or "").strip()
    if not key_id or not key_secret:
        return None, ({"error": "Razorpay keys not configured"}, 503)
    return razorpay.Client(auth=(key_id, key_secret)), None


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
    keys = row.keys()
    return {
        "id": row["id"],
        "invoice_id": row["invoice_id"],
        "plan_id": row["plan_id"],
        "plan_name": row["plan_name"],
        "amount_usd": float(row["amount_usd"] or 0),
        "currency": row["currency"] or "USD",
        "payment_method": row["payment_method"] or "Razorpay (UPI/Card)",
        "status": row["status"] or "PAID",
        "period_start": format_utc_iso(row["period_start"]),
        "period_end": format_utc_iso(row["period_end"]),
        "razorpay_order_id": row["razorpay_order_id"] if "razorpay_order_id" in keys else "",
        "razorpay_payment_id": row["razorpay_payment_id"] if "razorpay_payment_id" in keys else "",
        "created_at": format_utc_iso(row["created_at"]),
    }


def create_razorpay_order(user_id, plan_id):
    """Create a Razorpay INR order for a paid yearly plan."""
    normalized = (plan_id or "").strip().lower()
    plan = PLANS_BY_ID.get(normalized)
    if not plan or normalized == "free":
        return {"error": "Select a valid paid plan ('basic' or 'unlimited')."}, 400

    client, client_err = _get_razorpay_client()
    if client_err:
        return client_err

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT id FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"error": "User not found."}, 404
    finally:
        conn.close()

    amount_paise = int(plan["amount_inr_paise"])
    receipt_ref = f"rcpt_{user_id}_{normalized}_{int(datetime.now(timezone.utc).timestamp())}"

    try:
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt_ref[:40],
                "notes": {"user_id": str(user_id), "plan_id": normalized},
            }
        )
    except Exception as exc:
        return {"error": f"Failed to create Razorpay order: {exc}"}, 502

    return {
        "key_id": (Config.RAZORPAY_KEY_ID or "").strip(),
        "order_id": order["id"],
        "amount": order["amount"],
        "currency": order["currency"],
        "plan": plan,
    }, 200


def verify_and_activate_plan(
    user_id,
    plan_id,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
):
    """Verify Razorpay HMAC-SHA256 signature, upgrade user plan, and record invoice."""
    normalized = (plan_id or "").strip().lower()
    plan = PLANS_BY_ID.get(normalized)
    if not plan or normalized == "free":
        return {"ok": False, "error": "Invalid paid plan selected."}, 400

    order_id = (razorpay_order_id or "").strip()
    payment_id = (razorpay_payment_id or "").strip()
    signature = (razorpay_signature or "").strip()
    if not order_id or not payment_id or not signature:
        return {"ok": False, "error": "Missing Razorpay payment verification fields."}, 400

    client, client_err = _get_razorpay_client()
    if client_err:
        err_body, err_code = client_err
        return {"ok": False, **err_body}, err_code

    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            }
        )
    except razorpay.errors.SignatureVerificationError:
        return {
            "ok": False,
            "error": "Invalid payment signature. Verification failed.",
        }, 400

    # Verify order metadata matches this user and plan amount to prevent plan tampering
    try:
        order_info = client.order.fetch(order_id)
        notes = order_info.get("notes") or {}
        if str(order_info.get("amount")) != str(plan["amount_inr_paise"]):
            return {"ok": False, "error": "Order amount does not match selected plan."}, 400
        if notes.get("user_id") and str(notes.get("user_id")) != str(user_id):
            return {"ok": False, "error": "Order does not belong to this account."}, 403
        if notes.get("plan_id") and str(notes.get("plan_id")) != normalized:
            return {"ok": False, "error": "Order plan does not match requested plan."}, 400
    except Exception:
        # Proceed only if fetch fails transiently? Reject cleanly so tampering can't pass
        return {"ok": False, "error": "Unable to verify order details with Razorpay."}, 502

    period_start = build_plan_expiry_iso(0)
    period_end = build_plan_expiry_iso(365)
    plan_name = f"{plan['name']} Plan"
    amount_usd = float(plan["price_usd"])

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row:
            return {"ok": False, "error": "User not found."}, 404

        # Guard against replay / duplicate invoice for the same Razorpay payment ID
        existing = conn.execute(
            "SELECT * FROM payments WHERE razorpay_payment_id = ?", (payment_id,)
        ).fetchone()
        if existing:
            if int(existing["user_id"]) != int(user_id):
                return {"ok": False, "error": "Payment ID already assigned to another user."}, 409
            used_birthdays = _get_used_birthdays_count(conn, user_id)
            return {
                "ok": True,
                "message": f"Payment already verified for {existing['plan_name']}!",
                "user": serialize_user(user_row, used_birthdays),
                "invoice": _serialize_payment(existing),
            }, 200

        conn.execute(
            """
            UPDATE users
            SET plan = ?, max_birthdays = ?, is_paid = TRUE, plan_expires_at = ?
            WHERE id = ?
            """,
            (normalized, plan["max_birthdays"], period_end, user_id),
        )

        invoice_id = _generate_invoice_id(conn)
        new_payment_id = conn.insert_returning_id(
            """
            INSERT INTO payments (
                user_id, invoice_id, plan_id, plan_name, amount_usd,
                currency, payment_method, status, period_start, period_end,
                razorpay_order_id, razorpay_payment_id, created_at
            )
            VALUES (?, ?, ?, ?, ?, 'USD', 'Razorpay (UPI/Card)', 'PAID', ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                invoice_id,
                normalized,
                plan_name,
                amount_usd,
                period_start,
                period_end,
                order_id,
                payment_id,
                period_start,
            ),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        payment_row = conn.execute(
            "SELECT * FROM payments WHERE id = ?", (new_payment_id,)
        ).fetchone()
        used_birthdays = _get_used_birthdays_count(conn, user_id)
    finally:
        conn.close()

    return {
        "ok": True,
        "message": f"Upgraded to {plan['name']} — Valid for 1 year!",
        "user": serialize_user(updated_row, used_birthdays),
        "invoice": _serialize_payment(payment_row),
    }, 200


def upgrade_user_plan(user_id, plan_id):
    """Switch a user to the Free tier (paid plans must go through Razorpay verification)."""
    normalized = (plan_id or "").strip().lower()
    plan = PLANS_BY_ID.get(normalized)
    if not plan:
        return {"error": "Invalid plan selected."}, 400
    if normalized != "free":
        return {
            "error": "Paid plans require Razorpay Checkout via /api/payment/create-order."
        }, 400

    period_start = build_plan_expiry_iso(0)
    period_end = build_plan_expiry_iso(365)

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
            SET plan = 'free', max_birthdays = ?, is_paid = FALSE, plan_expires_at = NULL
            WHERE id = ?
            """,
            (plan["max_birthdays"], user_id),
        )

        invoice_id = _generate_invoice_id(conn)
        new_payment_id = conn.insert_returning_id(
            """
            INSERT INTO payments (
                user_id, invoice_id, plan_id, plan_name, amount_usd,
                currency, payment_method, status, period_start, period_end,
                razorpay_order_id, razorpay_payment_id, created_at
            )
            VALUES (?, ?, 'free', 'Free Plan', 0, 'USD', 'Free Tier', 'PAID', ?, ?, '', '', ?)
            """,
            (user_id, invoice_id, period_start, period_end, period_start),
        )
        conn.commit()

        updated_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        payment_row = conn.execute(
            "SELECT * FROM payments WHERE id = ?", (new_payment_id,)
        ).fetchone()
        used_birthdays = _get_used_birthdays_count(conn, user_id)
    finally:
        conn.close()

    return {
        "message": "Switched to Free plan.",
        "plan": plan,
        "user": serialize_user(updated_row, used_birthdays),
        "payment": _serialize_payment(payment_row),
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
        used_birthdays = _get_used_birthdays_count(conn, user_id)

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
        else ("Free Tier" if plan_id == "free" else "Razorpay (UPI/Card)")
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
