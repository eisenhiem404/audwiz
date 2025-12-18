import stripe
from app.core.config import get_settings

settings = get_settings()
stripe.api_key = settings.stripe_secret_key


async def create_customer(email: str, name: str = None) -> str:
    """Create a Stripe customer and return customer ID."""
    customer = stripe.Customer.create(
        email=email,
        name=name
    )
    return customer.id


async def create_checkout_session(
    customer_id: str,
    plan: str,
    success_url: str,
    cancel_url: str
) -> str:
    """Create a Stripe checkout session and return the URL."""
    price_id = settings.stripe_price_monthly if plan == "monthly" else settings.stripe_price_yearly
    
    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{
            "price": price_id,
            "quantity": 1
        }],
        mode="subscription",
        success_url=success_url,
        cancel_url=cancel_url,
        allow_promotion_codes=True
    )
    
    return session.url


async def create_billing_portal_session(customer_id: str, return_url: str) -> str:
    """Create a Stripe billing portal session and return the URL."""
    session = stripe.billing_portal.Session.create(
        customer=customer_id,
        return_url=return_url
    )
    return session.url


def verify_webhook_signature(payload: bytes, sig_header: str) -> dict:
    """Verify Stripe webhook signature and return the event."""
    try:
        event = stripe.Webhook.construct_event(
            payload,
            sig_header,
            settings.stripe_webhook_secret
        )
        return event
    except stripe.error.SignatureVerificationError:
        raise ValueError("Invalid signature")


def get_subscription_status(subscription_id: str) -> dict:
    """Get subscription details from Stripe."""
    subscription = stripe.Subscription.retrieve(subscription_id)
    return {
        "status": subscription.status,
        "current_period_end": subscription.current_period_end,
        "plan": "yearly" if "year" in subscription.plan.interval else "monthly"
    }

