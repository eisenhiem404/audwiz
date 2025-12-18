from pydantic import BaseModel
from typing import Literal, Optional


class CreateCheckoutRequest(BaseModel):
    plan: Literal["monthly", "yearly"]


class CheckoutSessionResponse(BaseModel):
    checkout_url: str


class PortalResponse(BaseModel):
    portal_url: str

