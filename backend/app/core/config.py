from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    # Database - defaults to SQLite for local development
    database_url: str = "sqlite:///./audwiz.db"
    
    # OpenAI
    openai_api_key: str = ""  # Required for AI features
    transcription_model: str = "gpt-4o-mini-transcribe"
    classification_model: str = "gpt-4o-mini"
    generation_model: str = "gpt-4o-mini"
    
    # JWT - defaults for development (change in production!)
    jwt_secret_key: str = "dev-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7 days
    
    # Google OAuth
    google_client_id: str = ""  # Required for auth
    
    # Stripe - defaults for development
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_monthly: str = "price_monthly"
    stripe_price_yearly: str = "price_yearly"
    
    # App
    frontend_url: str = "http://localhost:8081"
    backend_url: str = "http://localhost:8000"
    
    # Cache
    generation_cache_ttl: int = 86400  # 24 hours
    
    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()

