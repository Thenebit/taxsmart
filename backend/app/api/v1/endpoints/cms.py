"""Public CMS endpoint — serves dynamic content to frontend."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.models import CMSContent, SubscriptionPlanConfig, Testimonial, SiteAsset, Policy, ContactMessage

router = APIRouter()


@router.get("/content")
async def get_all_content(db: AsyncSession = Depends(get_db)):
    """Return all active CMS content as a flat key-value map."""
    result = await db.execute(select(CMSContent).where(CMSContent.is_active == True))
    items = result.scalars().all()
    return {item.key: {"value": item.value, "type": item.content_type, "metadata": item.cms_metadata} for item in items}


@router.get("/content/{section}")
async def get_section_content(section: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(CMSContent).where(CMSContent.section == section, CMSContent.is_active == True)
    )
    items = result.scalars().all()
    return {item.key: {"value": item.value, "type": item.content_type, "metadata": item.cms_metadata} for item in items}


@router.get("/plans")
async def get_public_plans(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SubscriptionPlanConfig)
        .where(SubscriptionPlanConfig.is_active == True)
        .order_by(SubscriptionPlanConfig.display_order)
    )
    plans = result.scalars().all()
    return [
        {
            "id": str(p.id),
            "plan_key": p.plan_key,
            "name": p.name,
            "price_monthly": p.price_monthly,
            "price_annual": p.price_annual,
            "currency": p.currency,
            "features": p.features,
            "is_popular": p.is_popular,
            "max_transactions": p.max_transactions,
            "max_employees": p.max_employees,
            "max_users": p.max_users,
        }
        for p in plans
    ]


@router.get("/testimonials")
async def get_testimonials(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Testimonial)
        .where(Testimonial.is_active == True)
        .order_by(Testimonial.display_order)
    )
    items = result.scalars().all()
    return [
        {
            "id": str(t.id),
            "name": t.name,
            "role": t.role,
            "content": t.content,
            "avatar_url": t.avatar_url,
            "rating": t.rating,
        }
        for t in items
    ]


@router.get("/assets")
async def get_assets(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SiteAsset))
    assets = result.scalars().all()
    return {a.key: {"url": f"/uploads/{a.file_path}", "type": a.file_type} for a in assets}


@router.get("/policies/{policy_type}")
async def get_policy(policy_type: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Policy).where(Policy.type == policy_type))
    policy = result.scalar_one_or_none()
    if not policy:
        raise HTTPException(404, "Policy not found")
    return {
        "type": policy.type,
        "title": policy.title,
        "content": policy.content,
        "version": policy.version,
        "effective_date": policy.effective_date.isoformat() if policy.effective_date else None,
        "updated_at": policy.updated_at.isoformat() if policy.updated_at else None,
    }


class ContactRequest(BaseModel):
    name: str
    email: str
    subject: str | None = None
    message: str
    phone: str | None = None


@router.post("/contact")
async def submit_contact(data: ContactRequest, db: AsyncSession = Depends(get_db)):
    msg = ContactMessage(
        name=data.name, email=data.email, subject=data.subject,
        message=data.message, phone=data.phone,
    )
    db.add(msg)
    await db.commit()
    return {"message": "Your message has been received. We'll get back to you soon."}


# ─── Theme Settings ───────────────────────────────────────────────────────────
THEME_CACHE: dict = {}

@router.get("/theme")
async def get_theme(db: AsyncSession = Depends(get_db)):
    """Get current theme colors."""
    result = await db.execute(select(CMSContent).where(CMSContent.key == "_theme_colors"))
    item = result.scalar_one_or_none()
    if not item or not item.value:
        return {}
    import json
    try:
        return json.loads(item.value)
    except Exception:
        return {}


@router.put("/theme")
async def save_theme(data: dict, db: AsyncSession = Depends(get_db)):
    """Save theme colors (admin only)."""
    import json
    result = await db.execute(select(CMSContent).where(CMSContent.key == "_theme_colors"))
    item = result.scalar_one_or_none()
    if item:
        item.value = json.dumps(data)
    else:
        item = CMSContent(key="_theme_colors", section="theme", content_type="json", value=json.dumps(data), is_active=True)
        db.add(item)
    await db.commit()
    return {"message": "Theme saved successfully"}


@router.put("/policies/{policy_type}")
async def update_policy(policy_type: str, data: dict, db: AsyncSession = Depends(get_db)):
    """Update a policy (admin only)."""
    from app.models import Policy
    result = await db.execute(select(Policy).where(Policy.type == policy_type))
    policy = result.scalar_one_or_none()
    if policy:
        for k, v in data.items():
            if hasattr(policy, k): setattr(policy, k, v)
    else:
        from datetime import datetime, timezone
        policy = Policy(type=policy_type, title=data.get('title',''), content=data.get('content',''), version=data.get('version','1.0'), effective_date=datetime.now(timezone.utc))
        db.add(policy)
    await db.commit()
    return {"message": "Policy updated"}
