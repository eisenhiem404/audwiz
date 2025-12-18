import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.core.middleware import RequestLoggingMiddleware, RateLimitMiddleware
from app.db.database import engine, Base
from app.api.routes import auth, ai, transformations, stripe

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

settings = get_settings()

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AudWiz API",
    description="AI-powered voice/text transformation API",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:8081", "http://localhost:19006"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Custom middleware
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(RateLimitMiddleware)

# Include routers
app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(transformations.router)
app.include_router(stripe.router)


@app.get("/")
async def root():
    return {"message": "AudWiz API", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}

