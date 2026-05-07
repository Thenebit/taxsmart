"""FastAPI dependency functions for authentication and authorization."""
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import decode_token, is_token_blacklisted
from app.models import User, UserRole, Business, AdminUser

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extract and validate current user from JWT."""
    token = credentials.credentials

    if await is_token_blacklisted(token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
        )

    payload = decode_token(token)
    user_id = payload.get("sub")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account deactivated")

    return user


async def get_current_business(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Business:
    """Get current user's business."""
    result = await db.execute(
        select(Business).where(Business.owner_id == current_user.id)
    )
    business = result.scalar_one_or_none()
    if not business:
        raise HTTPException(status_code=404, detail="Business profile not found")
    return business


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require admin or super_admin role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


async def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require super_admin role only."""
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required",
        )
    return current_user


async def get_optional_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> User | None:
    """Optional auth — returns user if authenticated, None otherwise."""
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    try:
        token = auth.split(" ", 1)[1]
        if await is_token_blacklisted(token):
            return None
        payload = decode_token(token)
        result = await db.execute(select(User).where(User.id == payload.get("sub")))
        return result.scalar_one_or_none()
    except Exception:
        return None


# ── Subscription plan ordering ────────────────────────────────────────────────
PLAN_LEVELS = {"free": 0, "freelancer": 1, "pro": 2, "enterprise": 3}


async def require_plan(minimum_plan: str):
    """Factory: returns a dependency that requires minimum subscription plan."""
    async def _check(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        from app.models import Business, Subscription
        business = await db.execute(select(Business).where(Business.owner_id == current_user.id))
        biz = business.scalar_one_or_none()
        if not biz:
            raise HTTPException(status_code=403, detail=f"Subscription required: {minimum_plan}")

        sub_result = await db.execute(select(Subscription).where(Subscription.business_id == biz.id))
        sub = sub_result.scalar_one_or_none()
        user_plan = "free"
        if sub:
            try:
                user_plan = sub.plan.value.lower() if hasattr(sub.plan, "value") else str(sub.plan).lower()
            except Exception:
                user_plan = "free"

        user_level = PLAN_LEVELS.get(user_plan, 0)
        required_level = PLAN_LEVELS.get(minimum_plan, 0)

        if user_level < required_level:
            raise HTTPException(
                status_code=402,
                detail=f"upgrade_required:{minimum_plan}:This feature requires the {minimum_plan.title()} plan or above."
            )
        return current_user
    return _check


async def require_admin_read(
    current_user: User = Depends(get_current_user),
) -> User:
    """Allow read-only admin access for viewer and accountant roles too."""
    allowed = [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.VIEWER, UserRole.ACCOUNTANT]
    if current_user.role not in allowed:
        raise HTTPException(status_code=403, detail="Admin read access required")
    return current_user
