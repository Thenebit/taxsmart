"""Tax rates endpoint — fully dynamic, editable from admin panel."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.api.v1.deps import get_current_user, require_admin
from app.models import User, TaxRate

router = APIRouter()


class TaxRateOut(BaseModel):
    id: str
    key: str
    name: str
    category: str
    rate: float
    unit: str
    description: Optional[str]
    is_active: bool
    display_order: Optional[int]
    effective_date: Optional[str]
    updated_at: Optional[str]


@router.get("/", response_model=list[TaxRateOut])
async def get_tax_rates(
    category: Optional[str] = None,
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """Get all tax rates. Publicly accessible so the frontend can load them."""
    query = select(TaxRate)
    if active_only:
        query = query.where(TaxRate.is_active == True)
    if category:
        query = query.where(TaxRate.category == category)
    query = query.order_by(TaxRate.category, TaxRate.display_order, TaxRate.name)
    result = await db.execute(query)
    rates = result.scalars().all()

    # If no rates in DB, seed defaults and return them
    if not rates:
        await _seed_default_rates(db)
        result = await db.execute(query)
        rates = result.scalars().all()

    return [
        TaxRateOut(
            id=str(r.id), key=r.key, name=r.name, category=r.category,
            rate=r.rate, unit=r.unit or "percent",
            description=r.description, is_active=r.is_active,
            display_order=r.display_order,
            effective_date=r.effective_date.isoformat() if r.effective_date else None,
            updated_at=r.updated_at.isoformat() if r.updated_at else None,
        )
        for r in rates
    ]


@router.get("/categories")
async def get_categories(db: AsyncSession = Depends(get_db)):
    """Get distinct tax categories."""
    result = await db.execute(select(TaxRate.category).distinct().where(TaxRate.is_active == True))
    return sorted(set(r[0] for r in result.fetchall()))


@router.put("/{rate_id}", dependencies=[Depends(require_admin)])
async def update_tax_rate(
    rate_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a tax rate (admin only)."""
    result = await db.execute(select(TaxRate).where(TaxRate.id == rate_id))
    rate = result.scalar_one_or_none()
    if not rate:
        raise HTTPException(404, "Tax rate not found")
    for k, v in data.items():
        if hasattr(rate, k) and k not in ['id', 'created_at']:
            setattr(rate, k, v)
    rate.updated_by = current_user.id
    rate.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": f"Tax rate '{rate.name}' updated successfully"}


@router.post("/", dependencies=[Depends(require_admin)])
async def create_tax_rate(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new tax rate (admin only)."""
    if not data.get('key') or not data.get('name') or not data.get('category'):
        raise HTTPException(400, "key, name, and category are required")

    # Check key uniqueness
    existing = await db.execute(select(TaxRate).where(TaxRate.key == data['key']))
    if existing.scalar_one_or_none():
        raise HTTPException(400, f"Tax rate with key '{data['key']}' already exists")

    rate = TaxRate(
        key=data['key'], name=data['name'], category=data['category'],
        rate=data.get('rate', 0), unit=data.get('unit', 'percent'),
        description=data.get('description'), is_active=data.get('is_active', True),
        display_order=data.get('display_order', 99),
        updated_by=current_user.id,
        updated_at=datetime.now(timezone.utc),
    )
    db.add(rate)
    await db.commit()
    return {"message": f"Tax rate '{data['name']}' created", "id": str(rate.id)}


@router.delete("/{rate_id}", dependencies=[Depends(require_admin)])
async def delete_tax_rate(
    rate_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete a tax rate."""
    result = await db.execute(select(TaxRate).where(TaxRate.id == rate_id))
    rate = result.scalar_one_or_none()
    if not rate:
        raise HTTPException(404, "Not found")
    rate.is_active = False
    await db.commit()
    return {"message": "Tax rate deactivated"}


async def _seed_default_rates(db: AsyncSession):
    """Seed Ghana 2025 GRA tax rates into the database."""
    count = await db.scalar(select(func.count(TaxRate.id)))
    if count and count > 0:
        return

    defaults = [
        # VAT
        {"key": "vat_standard", "name": "VAT Standard Rate", "category": "VAT", "rate": 15.0, "unit": "percent", "description": "Standard VAT rate on goods and services in Ghana"},
        {"key": "vat_flat", "name": "VAT Flat Rate Scheme (VFRS)", "category": "VAT", "rate": 3.0, "unit": "percent", "description": "For retailers with turnover below GHS 500,000"},
        {"key": "nhil", "name": "National Health Insurance Levy (NHIL)", "category": "VAT", "rate": 2.5, "unit": "percent", "description": "Charged alongside VAT on standard-rated supplies"},
        {"key": "getfund", "name": "GETFund Levy", "category": "VAT", "rate": 2.5, "unit": "percent", "description": "Ghana Education Trust Fund levy on VAT-able supplies"},
        # PAYE
        {"key": "paye_band_1", "name": "PAYE Band 1 (0 - GHS 490/month)", "category": "PAYE", "rate": 0.0, "unit": "percent", "description": "First GHS 490 of monthly income is tax-free"},
        {"key": "paye_band_2", "name": "PAYE Band 2 (GHS 491 - 600/month)", "category": "PAYE", "rate": 5.0, "unit": "percent", "description": "5% on income from GHS 491 to GHS 600"},
        {"key": "paye_band_3", "name": "PAYE Band 3 (GHS 601 - 730/month)", "category": "PAYE", "rate": 10.0, "unit": "percent", "description": "10% on income from GHS 601 to GHS 730"},
        {"key": "paye_band_4", "name": "PAYE Band 4 (GHS 731 - 3,896/month)", "category": "PAYE", "rate": 17.5, "unit": "percent", "description": "17.5% on income from GHS 731 to GHS 3,896"},
        {"key": "paye_band_5", "name": "PAYE Band 5 (GHS 3,897 - 19,659/month)", "category": "PAYE", "rate": 25.0, "unit": "percent", "description": "25% on income from GHS 3,897 to GHS 19,659"},
        {"key": "paye_band_6", "name": "PAYE Band 6 (Above GHS 19,659/month)", "category": "PAYE", "rate": 35.0, "unit": "percent", "description": "35% on income above GHS 19,659 per month"},
        # CIT
        {"key": "cit_standard", "name": "Corporate Income Tax (Standard)", "category": "CIT", "rate": 25.0, "unit": "percent", "description": "Standard CIT rate for most companies in Ghana"},
        {"key": "cit_sme", "name": "CIT — SME Rate", "category": "CIT", "rate": 25.0, "unit": "percent", "description": "Same as standard rate; reduced rates apply to specific sectors"},
        {"key": "cit_financial", "name": "CIT — Financial Institutions", "category": "CIT", "rate": 25.0, "unit": "percent", "description": "Rate for banks, insurance and financial institutions"},
        {"key": "cit_mining", "name": "CIT — Mining Companies", "category": "CIT", "rate": 35.0, "unit": "percent", "description": "Higher rate for companies engaged in mining operations"},
        {"key": "cit_petroleum", "name": "CIT — Petroleum Companies", "category": "CIT", "rate": 35.0, "unit": "percent", "description": "Higher rate for petroleum upstream companies"},
        # WHT
        {"key": "wht_dividends", "name": "WHT on Dividends", "category": "WHT", "rate": 8.0, "unit": "percent", "description": "Withheld at source on dividends paid to residents"},
        {"key": "wht_interest", "name": "WHT on Interest", "category": "WHT", "rate": 8.0, "unit": "percent", "description": "Withheld on interest paid to resident individuals"},
        {"key": "wht_rent", "name": "WHT on Rent", "category": "WHT", "rate": 8.0, "unit": "percent", "description": "Withheld on commercial rent payments"},
        {"key": "wht_royalties", "name": "WHT on Royalties", "category": "WHT", "rate": 15.0, "unit": "percent", "description": "WHT on royalty payments to residents"},
        {"key": "wht_services", "name": "WHT on Service Fees", "category": "WHT", "rate": 5.0, "unit": "percent", "description": "WHT on payments for services rendered by residents"},
        {"key": "wht_supply", "name": "WHT on Supply of Goods", "category": "WHT", "rate": 3.0, "unit": "percent", "description": "WHT on payments for goods supplied by residents"},
        {"key": "wht_nonresident", "name": "WHT — Non-Resident (General)", "category": "WHT", "rate": 20.0, "unit": "percent", "description": "General WHT rate for payments to non-residents"},
        # SSNIT
        {"key": "ssnit_employer", "name": "SSNIT — Employer Contribution", "category": "SSNIT", "rate": 13.0, "unit": "percent", "description": "Employer SSNIT contribution on basic salary"},
        {"key": "ssnit_employee", "name": "SSNIT — Employee Contribution", "category": "SSNIT", "rate": 5.5, "unit": "percent", "description": "Employee SSNIT contribution deducted from salary"},
        {"key": "ssnit_tier2", "name": "SSNIT Tier 2 (Occupational Pension)", "category": "SSNIT", "rate": 5.0, "unit": "percent", "description": "Mandatory occupational pension — managed by trustees"},
    ]

    for i, d in enumerate(defaults):
        rate = TaxRate(
            key=d["key"], name=d["name"], category=d["category"],
            rate=d["rate"], unit=d["unit"], description=d.get("description"),
            is_active=True, display_order=i,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(rate)
    await db.commit()
