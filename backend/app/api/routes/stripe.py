from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import User, Subscription
from app.core.config import get_settings
from app.core.security import get_current_user_id
from app.services.stripe_service import (
    create_customer,
    create_checkout_session,
    create_billing_portal_session,
    verify_webhook_signature
)
from app.schemas.stripe import CreateCheckoutRequest, CheckoutSessionResponse, PortalResponse

router = APIRouter(tags=["stripe"])
settings = get_settings()


@router.post("/stripe/create-checkout-session", response_model=CheckoutSessionResponse)
async def create_checkout(
    request: CreateCheckoutRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Create a Stripe checkout session for subscription."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    subscription = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    
    # Create Stripe customer if doesn't exist
    if not subscription or not subscription.stripe_customer_id:
        customer_id = await create_customer(user.email, user.name)
        if not subscription:
            subscription = Subscription(user_id=user_id, stripe_customer_id=customer_id)
            db.add(subscription)
        else:
            subscription.stripe_customer_id = customer_id
        db.commit()
    else:
        customer_id = subscription.stripe_customer_id
    
    success_url = f"{settings.frontend_url}/subscription/success"
    cancel_url = f"{settings.frontend_url}/subscription/cancel"
    
    checkout_url = await create_checkout_session(
        customer_id=customer_id,
        plan=request.plan,
        success_url=success_url,
        cancel_url=cancel_url
    )
    
    return CheckoutSessionResponse(checkout_url=checkout_url)


@router.get("/billing/portal", response_model=PortalResponse)
async def get_billing_portal(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get Stripe billing portal URL."""
    subscription = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    
    if not subscription or not subscription.stripe_customer_id:
        raise HTTPException(status_code=400, detail="No subscription found")
    
    return_url = f"{settings.frontend_url}/account"
    portal_url = await create_billing_portal_session(
        customer_id=subscription.stripe_customer_id,
        return_url=return_url
    )
    
    return PortalResponse(portal_url=portal_url)


@router.post("/stripe/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None, alias="stripe-signature"),
    db: Session = Depends(get_db)
):
    """Handle Stripe webhook events."""
    payload = await request.body()
    
    try:
        event = verify_webhook_signature(payload, stripe_signature)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    
    event_type = event["type"]
    data = event["data"]["object"]
    
    if event_type == "checkout.session.completed":
        # Get customer ID and subscription ID
        customer_id = data.get("customer")
        subscription_id = data.get("subscription")
        
        if customer_id and subscription_id:
            subscription = db.query(Subscription).filter(
                Subscription.stripe_customer_id == customer_id
            ).first()
            
            if subscription:
                subscription.stripe_subscription_id = subscription_id
                subscription.status = "active"
                db.commit()
    
    elif event_type == "customer.subscription.updated":
        subscription_id = data.get("id")
        status = data.get("status")
        current_period_end = data.get("current_period_end")
        
        subscription = db.query(Subscription).filter(
            Subscription.stripe_subscription_id == subscription_id
        ).first()
        
        if subscription:
            subscription.status = status
            if current_period_end:
                subscription.current_period_end = datetime.fromtimestamp(current_period_end)
            
            # Determine plan from price
            items = data.get("items", {}).get("data", [])
            if items:
                price_id = items[0].get("price", {}).get("id")
                if price_id == settings.stripe_price_yearly:
                    subscription.plan = "yearly"
                else:
                    subscription.plan = "monthly"
            
            db.commit()
    
    elif event_type == "customer.subscription.deleted":
        subscription_id = data.get("id")
        
        subscription = db.query(Subscription).filter(
            Subscription.stripe_subscription_id == subscription_id
        ).first()
        
        if subscription:
            subscription.status = "canceled"
            db.commit()
    
    elif event_type == "invoice.payment_failed":
        subscription_id = data.get("subscription")
        
        subscription = db.query(Subscription).filter(
            Subscription.stripe_subscription_id == subscription_id
        ).first()
        
        if subscription:
            subscription.status = "past_due"
            db.commit()
    
    return {"received": True}

