import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.db.database import Base


def generate_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=True)
    picture = Column(Text, nullable=True)
    auth_provider = Column(String(50), default="google")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    subscription = relationship("Subscription", back_populates="user", uselist=False)
    transformations = relationship("Transformation", back_populates="user")


class Subscription(Base):
    __tablename__ = "subscriptions"
    
    user_id = Column(String(36), ForeignKey("users.id"), primary_key=True)
    stripe_customer_id = Column(String(255), nullable=True, index=True)
    stripe_subscription_id = Column(String(255), nullable=True, index=True)
    plan = Column(String(50), nullable=True)  # "monthly" | "yearly"
    status = Column(String(50), default="inactive")  # "active" | "past_due" | "canceled" | "inactive"
    current_period_end = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="subscription")


class Transformation(Base):
    __tablename__ = "transformations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    input_text = Column(Text, nullable=False)
    canonical_text = Column(Text, nullable=False)
    inferred_json = Column(Text, nullable=True)  # JSON stored as text for SQLite compatibility
    selected_json = Column(Text, nullable=True)
    outputs_json = Column(Text, nullable=True)
    input_language = Column(String(20), nullable=True)
    output_language = Column(String(20), nullable=True)
    input_hash = Column(String(64), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
    
    user = relationship("User", back_populates="transformations")
    
    __table_args__ = (
        Index("ix_transformations_user_created", "user_id", "created_at"),
    )

