"""
Immutable audit logging system.
- All actions are written to DB with SHA-256 hash chaining (tamper-evident)
- Admin actions are logged separately and cannot be altered even by super admins
- Real-time log streaming via Redis pub/sub
"""
import hashlib
import json
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

logger = structlog.get_logger()


class AuditLogger:
    """Immutable, hash-chained audit log writer."""

    async def log(
        self,
        db: AsyncSession,
        *,
        actor_id: Optional[str],
        actor_email: Optional[str],
        actor_role: str,
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        details: Optional[dict] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        status: str = "success",
    ) -> None:
        """Write an immutable audit log entry with hash chaining."""
        from app.models import AuditLog

        # Get last log hash for chaining
        result = await db.execute(
            select(AuditLog.hash).order_by(AuditLog.created_at.desc()).limit(1)
        )
        last_hash = result.scalar_one_or_none() or "GENESIS"

        # Build entry
        timestamp = datetime.now(timezone.utc).isoformat()
        entry_data = {
            "timestamp": timestamp,
            "actor_id": str(actor_id) if actor_id else None,
            "actor_email": actor_email,
            "actor_role": actor_role,
            "action": action,
            "resource_type": resource_type,
            "resource_id": str(resource_id) if resource_id else None,
            "details": details or {},
            "ip_address": ip_address,
            "status": status,
            "previous_hash": last_hash,
        }

        # Compute tamper-evident hash
        entry_hash = hashlib.sha256(
            json.dumps(entry_data, sort_keys=True).encode()
        ).hexdigest()

        audit_entry = AuditLog(
            actor_id=actor_id,
            actor_email=actor_email,
            actor_role=actor_role,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id else None,
            details=details or {},
            ip_address=ip_address,
            user_agent=user_agent,
            status=status,
            previous_hash=last_hash,
            hash=entry_hash,
        )
        db.add(audit_entry)
        await db.flush()

        # Publish to Redis for real-time monitoring
        try:
            from app.core.security import get_redis
            redis = await get_redis()
            await redis.publish(
                "audit_stream",
                json.dumps({
                    "id": str(audit_entry.id),
                    "timestamp": timestamp,
                    "actor_email": actor_email,
                    "actor_role": actor_role,
                    "action": action,
                    "resource_type": resource_type,
                    "status": status,
                    "ip_address": ip_address,
                }),
            )
        except Exception:
            pass  # Don't fail if Redis is down

        logger.info(
            "audit_logged",
            action=action,
            actor=actor_email,
            resource=resource_type,
            status=status,
        )


audit_logger = AuditLogger()


async def verify_audit_chain(db: AsyncSession) -> dict:
    """Verify the integrity of the audit log chain. Returns stats."""
    from app.models import AuditLog
    from sqlalchemy import func

    result = await db.execute(
        select(AuditLog).order_by(AuditLog.created_at.asc())
    )
    logs = result.scalars().all()

    if not logs:
        return {"valid": True, "total": 0, "tampered": 0}

    tampered = 0
    prev_hash = "GENESIS"

    for log in logs:
        # Recompute hash
        entry_data = {
            "timestamp": log.created_at.isoformat(),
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
        expected_hash = hashlib.sha256(
            json.dumps(entry_data, sort_keys=True).encode()
        ).hexdigest()

        if log.hash != expected_hash or log.previous_hash != prev_hash:
            tampered += 1
            logger.warning("audit_chain_tampered", log_id=str(log.id))

        prev_hash = log.hash

    return {
        "valid": tampered == 0,
        "total": len(logs),
        "tampered": tampered,
    }
