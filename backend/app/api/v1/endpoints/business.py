"""Business profile endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models import Business
from app.api.v1.deps import get_current_user, get_current_business
from app.models import User

router = APIRouter()

@router.get("/")
async def get_business(business: Business = Depends(get_current_business)):
    return {"id": str(business.id), "name": business.name, "tin": business.tin, "industry": business.industry, "business_type": business.business_type, "vat_registered": business.vat_registered, "address": business.address, "applicable_taxes": business.applicable_taxes}

@router.patch("/")
async def update_business(data: dict, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    for k, v in data.items():
        if hasattr(business, k) and k not in ["id", "owner_id"]:
            setattr(business, k, v)
    await db.commit()
    return {"message": "Business updated"}
