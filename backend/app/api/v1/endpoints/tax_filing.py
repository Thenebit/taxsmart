"""Tax filing endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.core.database import get_db
from app.models import TaxFiling, Business
from app.api.v1.deps import get_current_business

router = APIRouter()

@router.get("/")
async def list_filings(db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    result = await db.execute(select(TaxFiling).where(TaxFiling.business_id == business.id).order_by(desc(TaxFiling.due_date)))
    return [{"id": str(f.id), "tax_type": f.tax_type, "period": f.period, "due_date": f.due_date.isoformat(), "status": f.status, "total_payable": f.total_payable} for f in result.scalars().all()]

@router.post("/")
async def create_filing(data: dict, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    filing = TaxFiling(business_id=business.id, **{k: v for k, v in data.items() if k != "id"})
    db.add(filing); await db.commit()
    return {"id": str(filing.id), "message": "Filing created"}
