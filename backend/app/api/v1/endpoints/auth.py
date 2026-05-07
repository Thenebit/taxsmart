"""Authentication endpoints — login, register, refresh, logout, email verify."""
from datetime import datetime, timezone, timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr, field_validator

from app.core.database import get_db
from app.core.security import (
    verify_password, get_password_hash, create_access_token,
    create_refresh_token, decode_token, blacklist_token,
    is_token_blacklisted, validate_password_strength,
)
from app.core.audit import audit_logger
from app.models import User, Business, Subscription, SubscriptionPlan, SubscriptionStatus
from app.services.email_service import send_verification_email, send_password_reset_email

router = APIRouter()


# ─── Schemas ─────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: str | None = None
    business_name: str
    business_type: str = "sole_proprietor"
    tin: str | None = None

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if not validate_password_strength(v):
            raise ValueError(
                "Password must be 8+ chars with uppercase, lowercase, digit and special character"
            )
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v):
        if not validate_password_strength(v):
            raise ValueError("Password does not meet strength requirements")
        return v


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: dict


# ─── Register ─────────────────────────────────────────────────────────────────
@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(
    data: RegisterRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    # Check email uniqueness
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create user
    user = User(
        email=data.email,
        hashed_password=get_password_hash(data.password),
        full_name=data.full_name,
        phone=data.phone,
        email_verification_token=secrets.token_urlsafe(32),
    )
    db.add(user)
    await db.flush()

    # Create business
    business = Business(
        owner_id=user.id,
        name=data.business_name,
        business_type=data.business_type,
        tin=data.tin,
    )
    db.add(business)
    await db.flush()

    # Create free subscription with 14-day trial
    trial_end = datetime.now(timezone.utc) + timedelta(days=14)
    subscription = Subscription(
        business_id=business.id,
        plan=SubscriptionPlan.FREE,
        status=SubscriptionStatus.TRIALING,
        trial_end=trial_end,
    )
    db.add(subscription)
    await db.commit()

    # Send verification email async
    background_tasks.add_task(
        send_verification_email, user.email, user.full_name, user.email_verification_token
    )

    # Audit log
    await audit_logger.log(
        db,
        actor_id=user.id,
        actor_email=user.email,
        actor_role="business_owner",
        action="user.registered",
        resource_type="user",
        resource_id=user.id,
        ip_address=request.client.host if request.client else None,
    )

    access_token = create_access_token(user.id, {"role": user.role.value if hasattr(user.role, "value") else str(user.role), "business_id": str(business.id)})
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=_user_dict(user, business),
    )


# ─── Login ────────────────────────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse)
async def login(
    data: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    ip = request.client.host if request.client else "unknown"

    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    # Check account lockout
    if user and user.locked_until and user.locked_until > datetime.now(timezone.utc):
        raise HTTPException(
            status_code=403,
            detail=f"Account locked. Try again after {user.locked_until.strftime('%H:%M UTC')}",
        )

    if not user or not verify_password(data.password, user.hashed_password):
        if user:
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= 5:
                user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=30)
            await db.commit()
        # Audit failed login
        await audit_logger.log(
            db,
            actor_id=user.id if user else None,
            actor_email=data.email,
            actor_role="unknown",
            action="auth.login_failed",
            resource_type="user",
            ip_address=ip,
            status="failure",
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated. Contact support.")

    # Reset failed attempts
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = datetime.now(timezone.utc)

    # Get business
    biz_result = await db.execute(select(Business).where(Business.owner_id == user.id))
    business = biz_result.scalar_one_or_none()

    await db.commit()

    await audit_logger.log(
        db,
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role.value if hasattr(user.role, "value") else str(user.role),
        action="auth.login",
        resource_type="user",
        resource_id=user.id,
        ip_address=ip,
    )

    access_token = create_access_token(
        user.id, {"role": user.role.value if hasattr(user.role, "value") else str(user.role), "business_id": str(business.id) if business else None}
    )
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=_user_dict(user, business),
    )


# ─── Refresh Token ────────────────────────────────────────────────────────────
@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(data: RefreshRequest, db: AsyncSession = Depends(get_db)):
    if await is_token_blacklisted(data.refresh_token):
        raise HTTPException(status_code=401, detail="Token has been revoked")

    payload = decode_token(data.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")

    result = await db.execute(select(User).where(User.id == payload["sub"]))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    biz_result = await db.execute(select(Business).where(Business.owner_id == user.id))
    business = biz_result.scalar_one_or_none()

    # Blacklist old refresh token, issue new
    await blacklist_token(data.refresh_token, expire_seconds=7 * 24 * 3600)

    new_access = create_access_token(user.id, {"role": user.role.value if hasattr(user.role, "value") else str(user.role), "business_id": str(business.id) if business else None})
    new_refresh = create_refresh_token(user.id)

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        user=_user_dict(user, business),
    )


# ─── Logout ───────────────────────────────────────────────────────────────────
@router.post("/logout")
async def logout(request: Request, db: AsyncSession = Depends(get_db)):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        await blacklist_token(token, expire_seconds=3600)
    return {"message": "Logged out successfully"}


# ─── Forgot Password ──────────────────────────────────────────────────────────
@router.post("/forgot-password")
async def forgot_password(
    data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    # Always return success to prevent email enumeration
    if user:
        token = secrets.token_urlsafe(32)
        user.password_reset_token = token
        user.password_reset_expires = datetime.now(timezone.utc) + timedelta(hours=2)
        await db.commit()
        background_tasks.add_task(send_password_reset_email, user.email, user.full_name, token)

    return {"message": "If that email exists, a reset link has been sent."}


# ─── Reset Password ───────────────────────────────────────────────────────────
@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User).where(User.password_reset_token == data.token)
    )
    user = result.scalar_one_or_none()

    if not user or not user.password_reset_expires:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    if user.password_reset_expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")

    user.hashed_password = get_password_hash(data.new_password)
    user.password_reset_token = None
    user.password_reset_expires = None
    await db.commit()

    return {"message": "Password reset successfully. Please log in."}


# ─── Email Verification ───────────────────────────────────────────────────────
@router.get("/verify-email/{token}")
async def verify_email(token: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User).where(User.email_verification_token == token)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid verification token")

    user.is_email_verified = True
    user.email_verification_token = None
    await db.commit()
    return {"message": "Email verified successfully"}


# ─── Helper ───────────────────────────────────────────────────────────────────
def _user_dict(user: User, business: Business | None, subscription=None) -> dict:
    plan = "free"
    if subscription:
        try:
            plan = subscription.plan.value if hasattr(subscription.plan, "value") else str(subscription.plan)
        except Exception:
            plan = "free"
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.value if hasattr(user.role, "value") else str(user.role),
        "is_email_verified": user.is_email_verified,
        "business_id": str(business.id) if business else None,
        "business_name": business.name if business else None,
        "avatar_url": user.avatar_url,
        "plan": plan.lower(),
    }
