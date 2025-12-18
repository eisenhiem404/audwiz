from pydantic import BaseModel
from typing import Optional


class GoogleAuthRequest(BaseModel):
    id_token: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    picture: Optional[str] = None


class SubscriptionResponse(BaseModel):
    status: str
    plan: Optional[str] = None


class AuthResponse(BaseModel):
    access_token: str
    user: UserResponse
    subscription: SubscriptionResponse

