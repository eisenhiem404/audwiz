import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import User, Subscription
from app.core.security import verify_google_token, create_access_token
from app.schemas.auth import GoogleAuthRequest, AuthResponse, UserResponse, SubscriptionResponse

router = APIRouter(prefix="/auth", tags=["auth"])

# Allow dev mode in development
DEV_MODE = os.getenv("DEV_MODE", "false").lower() == "true"


@router.post("/google", response_model=AuthResponse)
async def google_auth(request: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Authenticate with Google and return JWT token."""
    
    token = request.id_token
    
    # Handle dev mode tokens (format: dev_token_email@example.com)
    if token.startswith("dev_token_"):
        if not DEV_MODE:
            raise HTTPException(status_code=400, detail="Dev mode is disabled")
        
        email = token.replace("dev_token_", "")
        if not email or "@" not in email:
            raise HTTPException(status_code=400, detail="Invalid dev token format")
        
        google_user = {
            "email": email,
            "name": email.split("@")[0].title(),
            "picture": None
        }
    else:
        # Verify real Google token
        google_user = await verify_google_token(token)
    
    # Check if user exists
    user = db.query(User).filter(User.email == google_user["email"]).first()
    
    if not user:
        # Create new user
        user = User(
            email=google_user["email"],
            name=google_user.get("name"),
            picture=google_user.get("picture"),
            auth_provider="google" if not token.startswith("dev_token_") else "dev"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
        # Create subscription record - active in dev mode for testing
        subscription = Subscription(
            user_id=user.id, 
            status="active" if DEV_MODE else "inactive"
        )
        db.add(subscription)
        db.commit()
    else:
        # Update user info
        user.name = google_user.get("name", user.name)
        user.picture = google_user.get("picture", user.picture)
        db.commit()
    
    # Get subscription
    subscription = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not subscription:
        subscription = Subscription(
            user_id=user.id, 
            status="active" if DEV_MODE else "inactive"
        )
        db.add(subscription)
        db.commit()
    
    # Create JWT token
    access_token = create_access_token(data={"sub": user.id, "email": user.email})
    
    return AuthResponse(
        access_token=access_token,
        user=UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            picture=user.picture
        ),
        subscription=SubscriptionResponse(
            status=subscription.status,
            plan=subscription.plan
        )
    )
