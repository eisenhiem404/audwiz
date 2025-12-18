import time
import uuid
import logging
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from collections import defaultdict
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

# Simple in-memory rate limiting (use Redis in production)
rate_limit_store = defaultdict(list)
RATE_LIMIT_REQUESTS = 100
RATE_LIMIT_WINDOW = 60  # seconds


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = str(uuid.uuid4())[:8]
        request.state.request_id = request_id
        
        start_time = time.time()
        
        response = await call_next(request)
        
        process_time = time.time() - start_time
        
        logger.info(
            f"[{request_id}] {request.method} {request.url.path} "
            f"- {response.status_code} - {process_time:.3f}s"
        )
        
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = str(process_time)
        
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Skip rate limiting for webhook
        if request.url.path == "/stripe/webhook":
            return await call_next(request)
        
        # Get user identifier (IP or user ID from token)
        client_ip = request.client.host if request.client else "unknown"
        
        # Try to get user_id from authorization header for more granular limiting
        identifier = client_ip
        auth_header = request.headers.get("authorization", "")
        if auth_header.startswith("Bearer "):
            # Use token hash as identifier (don't decode, just use for identification)
            identifier = f"token:{hash(auth_header)}"
        
        now = datetime.utcnow()
        window_start = now - timedelta(seconds=RATE_LIMIT_WINDOW)
        
        # Clean old entries
        rate_limit_store[identifier] = [
            ts for ts in rate_limit_store[identifier] 
            if ts > window_start
        ]
        
        # Check rate limit
        if len(rate_limit_store[identifier]) >= RATE_LIMIT_REQUESTS:
            return Response(
                content='{"detail": "Rate limit exceeded"}',
                status_code=429,
                media_type="application/json"
            )
        
        # Record request
        rate_limit_store[identifier].append(now)
        
        return await call_next(request)

