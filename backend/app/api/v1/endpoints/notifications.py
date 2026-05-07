"""Notifications endpoint — real DB-backed, with admin broadcast capability."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.api.v1.deps import get_current_user, require_admin
from app.models import User, Notification

router = APIRouter()


@router.get("/")
async def list_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all notifications for the current user."""
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    )
    notifs = result.scalars().all()
    return [
        {
            "id": str(n.id),
            "title": n.title,
            "message": n.message,
            "type": n.type,
            "is_read": n.is_read,
            "action_url": n.action_url,
            "action_label": n.action_label,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        }
        for n in notifs
    ]


@router.patch("/{notif_id}")
async def mark_notification(
    notif_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a notification as read/unread."""
    result = await db.execute(
        select(Notification).where(
            Notification.id == notif_id,
            Notification.user_id == current_user.id
        )
    )
    notif = result.scalar_one_or_none()
    if not notif:
        raise HTTPException(404, "Notification not found")
    notif.is_read = data.get("is_read", True)
    await db.commit()
    return {"message": "Updated"}


@router.post("/mark-all-read")
async def mark_all_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark all notifications as read."""
    result = await db.execute(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        )
    )
    notifs = result.scalars().all()
    for n in notifs:
        n.is_read = True
    await db.commit()
    return {"message": f"Marked {len(notifs)} notifications as read"}


@router.delete("/{notif_id}")
async def delete_notification(
    notif_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a notification."""
    result = await db.execute(
        select(Notification).where(
            Notification.id == notif_id,
            Notification.user_id == current_user.id
        )
    )
    notif = result.scalar_one_or_none()
    if notif:
        await db.delete(notif)
        await db.commit()
    return {"message": "Deleted"}


# ── Admin: Send notifications ─────────────────────────────────────────────────

class SendNotifRequest(BaseModel):
    title: str
    message: str
    type: str = "info"
    action_url: Optional[str] = None
    action_label: Optional[str] = None
    target: str = "all"   # "all" | "user:<user_id>" | "plan:<plan_key>"
    plan_filter: Optional[str] = None  # only for target=plan


@router.post("/admin/send", dependencies=[Depends(require_admin)])
async def send_notification(
    data: SendNotifRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Admin: Send notification to users.
    target='all'             — send to every active user
    target='user:<user_id>' — send to specific user
    target='plan:<key>'     — send to users on a specific plan
    """
    # Determine recipients
    if data.target.startswith("user:"):
        user_id = data.target.split(":", 1)[1]
        q = select(User).where(User.id == user_id, User.is_active == True)
    else:
        q = select(User).where(User.is_active == True)

    result = await db.execute(q)
    users = result.scalars().all()

    if data.target == "all" and data.plan_filter:
        # Filter further by subscription plan
        from app.models import Business, Subscription
        filtered = []
        for u in users:
            biz = await db.execute(select(Business).where(Business.owner_id == u.id))
            biz = biz.scalar_one_or_none()
            if biz:
                sub = await db.execute(select(Subscription).where(Subscription.business_id == biz.id))
                sub = sub.scalar_one_or_none()
                if sub:
                    plan = sub.plan.value.lower() if hasattr(sub.plan, "value") else str(sub.plan).lower()
                    if plan == data.plan_filter.lower():
                        filtered.append(u)
        users = filtered

    count = 0
    for u in users:
        notif = Notification(
            user_id=u.id,
            title=data.title,
            message=data.message,
            type=data.type,
            action_url=data.action_url,
            action_label=data.action_label,
            is_read=False,
        )
        db.add(notif)
        count += 1

    await db.commit()
    return {"message": f"Notification sent to {count} user(s)", "count": count}


@router.get("/admin/stats", dependencies=[Depends(require_admin)])
async def notification_stats(db: AsyncSession = Depends(get_db)):
    """Get notification statistics."""
    total = await db.scalar(select(func.count(Notification.id))) or 0
    unread = await db.scalar(select(func.count(Notification.id)).where(Notification.is_read == False)) or 0
    return {"total": total, "unread": unread, "read": total - unread}
