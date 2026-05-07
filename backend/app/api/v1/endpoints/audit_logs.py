"""Comprehensive audit log endpoint — real data, hash-chained, tamper-evident."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, or_
from typing import Optional

from app.core.database import get_db
from app.api.v1.deps import get_current_user, require_admin_read
from app.models import User, AuditLog

router = APIRouter()


@router.get("/")
async def list_audit_logs(
    page: int = 1,
    limit: int = 50,
    action: Optional[str] = None,
    status: Optional[str] = None,
    actor_role: Optional[str] = None,
    search: Optional[str] = None,
    actor_email: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_read),
):
    """List all audit log entries with filtering and pagination."""
    q = select(AuditLog).order_by(desc(AuditLog.created_at))

    if action:
        q = q.where(AuditLog.action.ilike(f"%{action}%"))
    if status:
        q = q.where(AuditLog.status == status)
    if actor_role:
        q = q.where(AuditLog.actor_role == actor_role)
    if search:
        q = q.where(or_(
            AuditLog.actor_email.ilike(f"%{search}%"),
            AuditLog.action.ilike(f"%{search}%"),
            AuditLog.resource_type.ilike(f"%{search}%"),
            AuditLog.ip_address.ilike(f"%{search}%"),
        ))
    if actor_email:
        q = q.where(AuditLog.actor_email.ilike(f"%{actor_email}%"))

    total_result = await db.execute(select(func.count()).select_from(q.subquery()))
    total = total_result.scalar() or 0

    q = q.offset((page - 1) * limit).limit(limit)
    result = await db.execute(q)
    logs = result.scalars().all()

    return {
        "items": [
            {
                "id": str(log.id),
                "actor_id": str(log.actor_id) if log.actor_id else None,
                "actor_email": log.actor_email or "anonymous",
                "actor_role": log.actor_role or "unknown",
                "action": log.action,
                "resource_type": log.resource_type,
                "resource_id": str(log.resource_id) if log.resource_id else None,
                "ip_address": log.ip_address,
                "status": log.status,
                "details": log.details if isinstance(log.details, dict) else {},
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.get("/verify-chain")
async def verify_chain(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_read),
):
    """Verify the hash chain integrity of the audit log."""
    import hashlib, json
    result = await db.execute(
        select(AuditLog).order_by(AuditLog.created_at.asc())
    )
    logs = result.scalars().all()

    if not logs:
        return {"valid": True, "total": 0, "tampered": 0, "message": "No logs yet"}

    tampered = 0
    prev_hash = "GENESIS"
    for log in logs:
        entry = {
            "timestamp": log.created_at.isoformat() if log.created_at else "",
            "actor_id": str(log.actor_id) if log.actor_id else None,
            "actor_email": log.actor_email,
            "actor_role": log.actor_role,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": str(log.resource_id) if log.resource_id else None,
            "details": log.details or {},
            "ip_address": log.ip_address,
            "status": log.status,
            "previous_hash": prev_hash,
        }
        expected = hashlib.sha256(
            json.dumps(entry, sort_keys=True, default=str).encode()
        ).hexdigest()
        if log.hash and log.hash != expected:
            tampered += 1
        prev_hash = log.hash or expected

    return {
        "valid": tampered == 0,
        "total": len(logs),
        "tampered": tampered,
        "message": "Chain intact — no tampering detected" if tampered == 0
                   else f"WARNING: {tampered} entries may have been tampered with",
    }
