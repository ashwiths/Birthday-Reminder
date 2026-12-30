"""Razorpay payment integration stub."""

import razorpay  # noqa: F401 - reserved for Razorpay SDK client initialization


def get_razorpay_client():
    """Placeholder for creating a Razorpay API client."""
    # TODO: Initialize razorpay.Client(auth=(Config.RAZORPAY_KEY_ID, Config.RAZORPAY_KEY_SECRET))
    pass


def create_order(amount_paise, currency="INR", receipt=None):
    """Placeholder for creating a Razorpay payment order."""
    # TODO: Create order via Razorpay SDK
    pass


def verify_payment_signature(order_id, payment_id, signature):
    """Placeholder for verifying a Razorpay payment signature."""
    # TODO: Verify signature using Razorpay utility
    pass
