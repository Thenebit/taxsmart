"""Security utilities: JWT tokens, password hashing, rate limiting."""
from datetime import datetime, timedelta, timezone
from typing import Optional, Any
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Request, Response, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
import redis.asyncio as aioredis
import structlog

from app.core.config import settings

logger = structlog.get_logger()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def validate_password_strength(password: str) -> bool:
    """Enforce strong password: 8+ chars, uppercase, lowercase, digit, special char."""
    import re
    if len(password) < 8:
        return False
    if not re.search(r'[A-Z]', password):
        return False
    if not re.search(r'[a-z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False
    return True


# ─── JWT Tokens ──────────────────────────────────────────────────────────────
def create_access_token(subject: str, extra_claims: dict = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(subject: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "refresh",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    """Decode and validate JWT. Raises HTTPException on failure."""
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ─── Rate Limiting Middleware ─────────────────────────────────────────────────
_redis_client = None


async def get_redis():
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding window rate limiter using Redis."""

    AUTH_PATHS = ["/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/forgot-password"]

    async def dispatch(self, request: Request, call_next) -> Response:
        # Skip health checks
        if request.url.path in ["/health", "/metrics"]:
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path

        # Tighter limits for auth endpoints
        if any(path.startswith(p) for p in self.AUTH_PATHS):
            limit = settings.AUTH_RATE_LIMIT_PER_MINUTE
        else:
            limit = settings.RATE_LIMIT_PER_MINUTE

        try:
            redis = await get_redis()
            key = f"rl:{client_ip}:{path[:50]}"
            pipe = redis.pipeline()
            await pipe.incr(key)
            await pipe.expire(key, 60)
            results = await pipe.execute()
            count = results[0]

            if count > limit:
                logger.warning("rate_limit_exceeded", ip=client_ip, path=path, count=count)
                return Response(
                    content='{"detail":"Too many requests. Please slow down."}',
                    status_code=429,
                    media_type="application/json",
                    headers={"Retry-After": "60"},
                )
        except Exception:
            pass  # Don't block requests if Redis is down

        return await call_next(request)


# ─── Token blacklist (logout) ─────────────────────────────────────────────────
async def blacklist_token(token: str, expire_seconds: int = 3600):
    """Add token to Redis blacklist on logout."""
    try:
        redis = await get_redis()
        await redis.setex(f"blacklist:{token}", expire_seconds, "1")
    except Exception:
        pass


async def is_token_blacklisted(token: str) -> bool:
    try:
        redis = await get_redis()
        return await redis.exists(f"blacklist:{token}") > 0
    except Exception:
        return False
