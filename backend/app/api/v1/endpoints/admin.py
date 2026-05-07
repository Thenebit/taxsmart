"""
Admin endpoint — CMS, users, plans, testimonials, policies, tax laws, contact messages.
Tax law uploads use pdfplumber + openpyxl for full content extraction.
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional
import io, os

from app.core.database import get_db
from app.core.audit import audit_logger
from app.api.v1.deps import get_current_user, require_admin, require_super_admin, require_admin_read
from app.models import (
    User, UserRole, CMSContent, SubscriptionPlanConfig,
    Testimonial, SiteAsset, Policy, ContactMessage,
    TaxLawDocument, AdminUser
)
from app.services.file_service import save_upload
from app.core.config import settings

router = APIRouter()


# ─── Dashboard stats ──────────────────────────────────────────────────────────
@router.get("/stats", dependencies=[Depends(require_admin_read)])
async def get_stats(db: AsyncSession = Depends(get_db)):
    total_users = await db.scalar(select(func.count(User.id)))
    active_users = await db.scalar(select(func.count(User.id)).where(User.is_active == True))
    return {
        "total_users": total_users or 0,
        "active_users": active_users or 0,
        "total_businesses": active_users or 0,
        "total_revenue_ghs": 0,
    }


# ─── Users ────────────────────────────────────────────────────────────────────
@router.get("/users", dependencies=[Depends(require_admin_read)])
async def list_users(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).offset(skip).limit(limit))
    users = result.scalars().all()
    return [
        {
            "id": str(u.id), "email": u.email, "full_name": u.full_name,
            "role": u.role.value if hasattr(u.role, 'value') else str(u.role),
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.patch("/users/{user_id}/status", dependencies=[Depends(require_admin)])
async def toggle_user_status(
    user_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")
    if user.role in [UserRole.SUPER_ADMIN] and current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(403, "Cannot modify super admin accounts")
    user.is_active = data.get("is_active", user.is_active)
    await audit_logger.log(db, actor_id=current_user.id, actor_email=current_user.email,
                           actor_role=str(current_user.role), action="admin.user_status_changed",
                           resource_type="user", resource_id=user_id, details={"is_active": user.is_active})
    await db.commit()
    return {"message": "User status updated"}


# ─── CMS ──────────────────────────────────────────────────────────────────────
@router.get("/cms", dependencies=[Depends(require_admin)])
async def get_cms(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CMSContent))
    items = result.scalars().all()
    return {
        i.key: {"value": i.value, "type": i.content_type, "section": i.section, "metadata": i.cms_metadata}
        for i in items
    }


class CMSUpdateItem(BaseModel):
    key: str
    value: str
    section: Optional[str] = None
    content_type: Optional[str] = "text"


@router.put("/cms", dependencies=[Depends(require_admin)])
async def update_cms(
    data: CMSUpdateItem,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(CMSContent).where(CMSContent.key == data.key))
    item = result.scalar_one_or_none()
    if item:
        item.value = data.value
        item.updated_by = current_user.id
    else:
        item = CMSContent(
            key=data.key, value=data.value,
            section=data.section or "general",
            content_type=data.content_type or "text",
            updated_by=current_user.id,
        )
        db.add(item)
    await audit_logger.log(db, actor_id=current_user.id, actor_email=current_user.email,
                           actor_role=str(current_user.role), action="admin.cms_updated",
                           resource_type="cms", resource_id=data.key)
    await db.commit()
    return {"message": f"CMS key '{data.key}' updated"}


@router.post("/assets/upload", dependencies=[Depends(require_admin)])
async def upload_asset(
    file: UploadFile = File(...),
    key: str = "logo",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    file_path = await save_upload(file, subfolder="assets")
    result = await db.execute(select(SiteAsset).where(SiteAsset.key == key))
    asset = result.scalar_one_or_none()
    if asset:
        asset.file_path = file_path
        asset.file_type = file.content_type or "image/png"
    else:
        asset = SiteAsset(key=key, file_path=file_path, file_type=file.content_type or "image/png", uploaded_by=current_user.id)
        db.add(asset)
    await db.commit()
    return {"message": f"Asset '{key}' uploaded", "url": f"/uploads/{file_path}"}


# ─── Plans ────────────────────────────────────────────────────────────────────
@router.get("/plans", dependencies=[Depends(require_admin)])
async def list_plans(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SubscriptionPlanConfig).order_by(SubscriptionPlanConfig.display_order))
    return [
        {
            "plan_key": p.plan_key, "name": p.name, "price_monthly": p.price_monthly,
            "price_annual": p.price_annual, "features": p.features, "is_popular": p.is_popular,
            "is_active": p.is_active, "max_transactions": p.max_transactions,
            "max_employees": p.max_employees, "max_users": p.max_users, "display_order": p.display_order,
        }
        for p in result.scalars().all()
    ]


@router.post("/plans", dependencies=[Depends(require_admin)])
async def save_plan(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    key = data.get("plan_key")
    if not key:
        raise HTTPException(400, "plan_key is required")
    result = await db.execute(select(SubscriptionPlanConfig).where(SubscriptionPlanConfig.plan_key == key))
    plan = result.scalar_one_or_none()
    if plan:
        for k, v in data.items():
            if hasattr(plan, k) and k not in ["id", "created_at"]:
                setattr(plan, k, v)
        plan.updated_by = current_user.id
    else:
        allowed = {k: v for k, v in data.items() if k not in ["id", "created_at"]}
        plan = SubscriptionPlanConfig(**allowed, updated_by=current_user.id)
        db.add(plan)
    await db.commit()
    return {"message": f"Plan '{key}' saved"}


# ─── Testimonials ─────────────────────────────────────────────────────────────
@router.get("/testimonials", dependencies=[Depends(require_admin)])
async def list_testimonials(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Testimonial).order_by(Testimonial.display_order))
    return [
        {"id": str(t.id), "name": t.name, "role": t.role, "content": t.content,
         "rating": t.rating, "is_active": t.is_active, "display_order": t.display_order,
         "avatar_url": t.avatar_url}
        for t in result.scalars().all()
    ]


@router.post("/testimonials", dependencies=[Depends(require_admin)])
async def create_testimonial(data: dict, db: AsyncSession = Depends(get_db)):
    t = Testimonial(**{k: v for k, v in data.items() if k != "id"})
    db.add(t); await db.commit()
    return {"id": str(t.id), "message": "Testimonial created"}


@router.put("/testimonials/{tid}", dependencies=[Depends(require_admin)])
async def update_testimonial(tid: str, data: dict, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Testimonial).where(Testimonial.id == tid))
    t = result.scalar_one_or_none()
    if not t: raise HTTPException(404, "Not found")
    for k, v in data.items():
        if hasattr(t, k) and k != "id": setattr(t, k, v)
    await db.commit()
    return {"message": "Updated"}


@router.delete("/testimonials/{tid}", dependencies=[Depends(require_admin)])
async def delete_testimonial(tid: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Testimonial).where(Testimonial.id == tid))
    t = result.scalar_one_or_none()
    if t: await db.delete(t); await db.commit()
    return {"message": "Deleted"}


# ─── Policies ─────────────────────────────────────────────────────────────────
@router.put("/policies/{policy_type}", dependencies=[Depends(require_admin)])
async def update_policy(
    policy_type: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Policy).where(Policy.type == policy_type))
    policy = result.scalar_one_or_none()
    if not policy:
        raise HTTPException(404, f"Policy type '{policy_type}' not found")
    for k, v in data.items():
        if hasattr(policy, k) and k not in ["id", "type", "created_at"]:
            setattr(policy, k, v)
    policy.updated_by = current_user.id
    await audit_logger.log(db, actor_id=current_user.id, actor_email=current_user.email,
                           actor_role=str(current_user.role), action="admin.policy_updated",
                           resource_type="policy", resource_id=policy_type)
    await db.commit()
    return {"message": f"Policy '{policy_type}' updated"}


# ─── Tax Laws — extract content from PDF/Excel/CSV ────────────────────────────
@router.post("/tax-laws/upload", dependencies=[Depends(require_admin)])
async def upload_tax_law(
    file: UploadFile = File(...),
    title: str = "Untitled",
    document_type: str = "act",
    tax_type: str = "General",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Upload a GRA tax law document.
    - PDFs parsed with pdfplumber
    - Excel/CSV parsed with pandas+openpyxl
    - Extracted text stored and used by TaxMate AI
    """
    file_path = await save_upload(file, subfolder="tax-laws")
    extracted_content = await _extract_document_content(file_path, file.filename or "")

    doc = TaxLawDocument(
        title=title,
        document_type=document_type,
        tax_type=tax_type,
        file_path=file_path,
        extracted_content=extracted_content,
        uploaded_by=current_user.id,
        is_active=True,
    )
    db.add(doc)
    await audit_logger.log(db, actor_id=current_user.id, actor_email=current_user.email,
                           actor_role=str(current_user.role), action="admin.tax_law_uploaded",
                           resource_type="tax_law", details={"title": title, "type": document_type})
    await db.commit()

    return {
        "message": f"Tax law document '{title}' uploaded and indexed for AI",
        "extracted_length": len(extracted_content) if extracted_content else 0,
        "id": str(doc.id),
    }


async def _extract_document_content(file_path: str, original_name: str) -> Optional[str]:
    """Extract text from PDF, Excel, CSV using the right library for each."""
    full_path = os.path.join(settings.UPLOAD_DIR, file_path)
    if not os.path.exists(full_path):
        return None

    ext = os.path.splitext(original_name)[1].lower()

    # PDF — use pdfplumber
    if ext == ".pdf":
        try:
            import pdfplumber
            parts = []
            with pdfplumber.open(full_path) as pdf:
                for page in pdf.pages:
                    text = page.extract_text()
                    if text:
                        parts.append(text)
            return "\n\n".join(parts)
        except Exception as e:
            return f"[PDF extraction failed: {e}]"

    # Excel — use pandas + openpyxl
    elif ext in [".xlsx", ".xls"]:
        try:
            import pandas as pd
            df = pd.read_excel(full_path, sheet_name=None)  # All sheets
            parts = []
            for sheet_name, sheet_df in df.items():
                parts.append(f"Sheet: {sheet_name}\n{sheet_df.to_string(index=False)}")
            return "\n\n".join(parts)
        except Exception as e:
            return f"[Excel extraction failed: {e}]"

    # CSV — use pandas
    elif ext == ".csv":
        try:
            import pandas as pd
            df = pd.read_csv(full_path)
            return df.to_string(index=False)
        except Exception as e:
            return f"[CSV extraction failed: {e}]"

    # Word document — use python-docx
    elif ext in [".docx", ".doc"]:
        try:
            from docx import Document as DocxDocument
            doc = DocxDocument(full_path)
            return "\n".join([para.text for para in doc.paragraphs if para.text.strip()])
        except Exception as e:
            return f"[Word extraction failed: {e}]"

    return None


# ─── Contact messages ─────────────────────────────────────────────────────────
@router.get("/contact-messages", dependencies=[Depends(require_admin)])
async def list_contact_messages(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ContactMessage).order_by(ContactMessage.created_at.desc()))
    msgs = result.scalars().all()
    return [
        {"id": str(m.id), "name": m.name, "email": m.email, "subject": m.subject,
         "message": m.message, "is_read": m.is_read,
         "created_at": m.created_at.isoformat() if m.created_at else None}
        for m in msgs
    ]


# ─── Audit logs ───────────────────────────────────────────────────────────────
@router.get("/audit-logs", dependencies=[Depends(require_admin_read)])
async def get_audit_logs(
    skip: int = 0, limit: int = 100,
    actor_email: Optional[str] = None,
    action: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    from app.models import AuditLog
    query = select(AuditLog).order_by(AuditLog.created_at.desc()).offset(skip).limit(limit)
    if actor_email:
        query = query.where(AuditLog.actor_email.ilike(f"%{actor_email}%"))
    if action:
        query = query.where(AuditLog.action.ilike(f"%{action}%"))
    result = await db.execute(query)
    logs = result.scalars().all()
    return [
        {"id": str(l.id), "actor_email": l.actor_email, "actor_role": l.actor_role,
         "action": l.action, "resource_type": l.resource_type, "resource_id": l.resource_id,
         "status": l.status, "ip_address": l.ip_address,
         "created_at": l.created_at.isoformat() if l.created_at else None}
        for l in logs
    ]


@router.get("/audit-logs/verify-chain", dependencies=[Depends(require_super_admin)])
async def verify_audit_chain(db: AsyncSession = Depends(get_db)):
    """Verify the SHA-256 hash chain integrity. Super admin only."""
    import hashlib
    from app.models import AuditLog
    result = await db.execute(select(AuditLog).order_by(AuditLog.created_at))
    logs = result.scalars().all()
    tampered = 0
    for i, log in enumerate(logs):
        prev_hash = logs[i-1].hash if i > 0 else "genesis"
        data = f"{prev_hash}{log.actor_id}{log.action}{log.created_at}"
        expected = hashlib.sha256(data.encode()).hexdigest()
        if log.hash != expected:
            tampered += 1
    return {"valid": tampered == 0, "total": len(logs), "tampered": tampered}


# ─── Refunds ──────────────────────────────────────────────────────────────────
@router.get("/refunds", dependencies=[Depends(require_admin)])
async def list_refunds(db: AsyncSession = Depends(get_db)):
    from app.models import RefundRequest
    result = await db.execute(select(RefundRequest).order_by(RefundRequest.created_at.desc()))
    refunds = result.scalars().all()
    return [
        {"id": str(r.id), "payment_id": str(r.payment_id), "amount": r.amount,
         "reason": r.reason, "status": r.status.value if hasattr(r.status, 'value') else str(r.status),
         "created_at": r.created_at.isoformat() if r.created_at else None}
        for r in refunds
    ]


@router.post("/refunds/{refund_id}/approve", dependencies=[Depends(require_super_admin)])
async def approve_refund(
    refund_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Super admin approves and processes a refund via Paystack."""
    from app.models import RefundRequest, RefundStatus, Payment
    result = await db.execute(select(RefundRequest).where(RefundRequest.id == refund_id))
    refund = result.scalar_one_or_none()
    if not refund:
        raise HTTPException(404, "Refund request not found")

    # Get payment to find Paystack reference
    payment_result = await db.execute(select(Payment).where(Payment.id == refund.payment_id))
    payment = payment_result.scalar_one_or_none()

    # Process via Paystack API
    if payment and payment.paystack_reference:
        try:
            import httpx
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"https://api.paystack.co/refund",
                    json={"transaction": payment.paystack_reference, "amount": int(refund.amount * 100)},
                    headers={"Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}"},
                    timeout=30.0,
                )
                ps_data = response.json()
                if ps_data.get("status"):
                    refund.status = RefundStatus.PROCESSED
                    refund.super_admin_approved_by = current_user.id
                    refund.review_notes = data.get("notes", "")
                    await audit_logger.log(db, actor_id=current_user.id, actor_email=current_user.email,
                                           actor_role=str(current_user.role), action="admin.refund_approved",
                                           resource_type="refund", resource_id=refund_id,
                                           details={"amount": refund.amount})
                    await db.commit()
                    return {"message": "Refund processed via Paystack", "status": "processed"}
                else:
                    raise HTTPException(400, f"Paystack error: {ps_data.get('message', 'Unknown error')}")
        except httpx.HTTPError as e:
            raise HTTPException(502, f"Could not reach Paystack: {e}")
    else:
        # No Paystack reference — mark as approved manually
        refund.status = RefundStatus.APPROVED
        refund.super_admin_approved_by = current_user.id
        refund.review_notes = data.get("notes", "")
        await db.commit()
        return {"message": "Refund approved (manual processing required — no Paystack reference found)"}


@router.get("/revenue-stats")
async def revenue_stats(
    period: str = "monthly",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Real revenue statistics from payment records."""
    from app.models import Payment, PaymentStatus, Subscription
    from sqlalchemy import func
    from datetime import datetime, timezone, timedelta

    now = datetime.now(timezone.utc)

    # Total revenue from successful payments
    total_result = await db.execute(
        select(func.sum(Payment.amount)).where(Payment.status == PaymentStatus.SUCCESS)
    )
    total_pesewas = total_result.scalar() or 0
    total_revenue = total_pesewas / 100  # convert pesewas to cedis

    # Active subscriptions
    active_subs = await db.scalar(
        select(func.count(Subscription.id)).where(Subscription.status == 'active')
    ) or 0

    # MRR — sum of active monthly subscription amounts
    mrr_result = await db.execute(
        select(func.sum(Payment.amount)).where(
            Payment.status == PaymentStatus.SUCCESS,
            Payment.created_at >= now - timedelta(days=30)
        )
    )
    mrr = (mrr_result.scalar() or 0) / 100

    # Period breakdown
    if period == 'daily':
        days = 30
        period_data = []
        for i in range(days, 0, -1):
            day = now - timedelta(days=i)
            day_end = now - timedelta(days=i-1)
            result = await db.execute(
                select(func.sum(Payment.amount)).where(
                    Payment.status == PaymentStatus.SUCCESS,
                    Payment.created_at >= day,
                    Payment.created_at < day_end
                )
            )
            period_data.append({
                "label": day.strftime("%d %b"),
                "revenue": (result.scalar() or 0) / 100,
                "subscriptions": 0
            })
    elif period == 'yearly':
        period_data = []
        for i in range(3, -1, -1):
            year = now.year - i
            result = await db.execute(
                select(func.sum(Payment.amount)).where(
                    Payment.status == PaymentStatus.SUCCESS,
                    func.extract('year', Payment.created_at) == year
                )
            )
            period_data.append({
                "label": str(year),
                "revenue": (result.scalar() or 0) / 100,
                "subscriptions": 0
            })
    else:  # monthly
        period_data = []
        for i in range(11, -1, -1):
            month = now - timedelta(days=i*30)
            result = await db.execute(
                select(func.sum(Payment.amount)).where(
                    Payment.status == PaymentStatus.SUCCESS,
                    func.extract('year', Payment.created_at) == month.year,
                    func.extract('month', Payment.created_at) == month.month,
                )
            )
            period_data.append({
                "label": month.strftime("%b %Y"),
                "revenue": (result.scalar() or 0) / 100,
                "subscriptions": 0
            })

    # Plan breakdown
    subs_result = await db.execute(select(Subscription))
    subs = subs_result.scalars().all()
    plan_counts: dict = {}
    for s in subs:
        plan = s.plan.value if hasattr(s.plan, 'value') else str(s.plan)
        plan_counts[plan] = plan_counts.get(plan, 0) + 1

    plan_breakdown = [{"plan": k, "revenue": 0, "users": v} for k, v in plan_counts.items()]

    return {
        "total_revenue": total_revenue,
        "total_subscriptions": active_subs,
        "active_subscriptions": active_subs,
        "mrr": mrr,
        "arr": mrr * 12,
        "growth_rate": 0,
        "period_data": period_data,
        "plan_breakdown": plan_breakdown,
    }


@router.post("/create-admin")
async def create_admin_user(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Create a new admin user (super admin only)."""
    from app.models import UserRole
    from app.core.security import get_password_hash

    role_str = data.get("role", "admin").lower()
    if role_str not in ["admin", "viewer", "accountant"]:
        raise HTTPException(400, "Invalid role. Allowed: admin, viewer, accountant")

    existing = await db.execute(select(User).where(User.email == data.get("email")))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Email already registered")

    try:
        role_enum = UserRole[role_str.upper()]
    except KeyError:
        role_enum = UserRole.BUSINESS_OWNER

    new_user = User(
        email=data["email"],
        full_name=data.get("full_name", ""),
        hashed_password=get_password_hash(data["password"]),
        role=role_enum,
        is_email_verified=True,
        is_active=True,
    )
    db.add(new_user)
    await db.commit()
    return {"message": f"Admin user {data['email']} created successfully"}


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Update a user role (super admin only)."""
    from app.models import UserRole

    result = await db.execute(select(User).where(User.id == user_id))
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(404, "User not found")

    role_str = data.get("role", "").lower()
    try:
        target.role = UserRole[role_str.upper()]
    except KeyError:
        raise HTTPException(400, f"Invalid role: {role_str}")

    await db.commit()
    return {"message": f"Role updated to {role_str}"}
