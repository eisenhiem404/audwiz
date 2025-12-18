from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings
import logging

logger = logging.getLogger(__name__)
settings = get_settings()

# Fallback to SQLite for local development
SQLITE_FALLBACK = "sqlite:///./audwiz.db"


def create_db_engine():
    """Create database engine with fallback to SQLite."""
    db_url = settings.database_url
    
    if db_url.startswith("sqlite"):
        logger.info("Using SQLite database")
        return create_engine(
            db_url, 
            connect_args={"check_same_thread": False}
        )
    
    # Try PostgreSQL, fallback to SQLite if connection fails
    try:
        engine = create_engine(db_url)
        # Test connection
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Connected to PostgreSQL database")
        return engine
    except Exception as e:
        logger.warning(f"PostgreSQL connection failed: {e}")
        logger.info("Falling back to SQLite database")
        return create_engine(
            SQLITE_FALLBACK,
            connect_args={"check_same_thread": False}
        )


engine = create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

