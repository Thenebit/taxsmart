"""Transactions CRUD endpoint."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from datetime import datetime
from app.core.database import get_db
from app.models import Transaction, Business, User
from app.api.v1.deps import get_current_user, get_current_business

router = APIRouter()

@router.get("/")
async def list_transactions(
    skip: int = 0, limit: int = 50,
    type: str | None = None, search: str | None = None,
    db: AsyncSession = Depends(get_db),
    business: Business = Depends(get_current_business),
):
    query = select(Transaction).where(Transaction.business_id == business.id).order_by(desc(Transaction.date)).offset(skip).limit(limit)
    if type:
        query = query.where(Transaction.type == type)
    result = await db.execute(query)
    txns = result.scalars().all()
    return [{"id": str(t.id), "date": t.date.isoformat(), "description": t.description, "amount": t.amount, "type": t.type, "category": t.category, "vat_amount": t.vat_amount, "status": t.status} for t in txns]

@router.post("/", status_code=201)
async def create_transaction(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    txn = Transaction(business_id=business.id, user_id=current_user.id, **{k: v for k, v in data.items() if k not in ["id"]})
    db.add(txn)
    await db.commit()
    return {"id": str(txn.id), "message": "Transaction created"}

@router.put("/{txn_id}")
async def update_transaction(txn_id: str, data: dict, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    result = await db.execute(select(Transaction).where(Transaction.id == txn_id, Transaction.business_id == business.id))
    txn = result.scalar_one_or_none()
    if not txn: raise HTTPException(404, "Not found")
    for k, v in data.items():
        if hasattr(txn, k) and k not in ["id", "business_id"]: setattr(txn, k, v)
    await db.commit()
    return {"message": "Updated"}

@router.delete("/{txn_id}")
async def delete_transaction(txn_id: str, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    result = await db.execute(select(Transaction).where(Transaction.id == txn_id, Transaction.business_id == business.id))
    txn = result.scalar_one_or_none()
    if txn: await db.delete(txn); await db.commit()
    return {"message": "Deleted"}


@router.get("/template/csv")
async def download_csv_template():
    """Download CSV template for transaction import."""
    import os
    from fastapi.responses import FileResponse
    template_path = os.path.join(os.path.dirname(__file__), "../../../../templates/transactions_template.csv")
    abs_path = os.path.abspath(template_path)
    if not os.path.exists(abs_path):
        # Generate inline if file missing
        from fastapi.responses import Response
        csv_content = "date,description,amount,type,category,vat_applicable,notes\n2026-01-15,Sales Revenue - Retail,15600.00,income,Sales,true,Monthly retail sales\n2026-01-14,Office Rent,4200.00,expense,Rent,false,January 2026\n"
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=taxsmart_transactions_template.csv"}
        )
    return FileResponse(abs_path, media_type="text/csv", filename="taxsmart_transactions_template.csv")


@router.get("/export/csv")
async def export_transactions_csv(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """Export all transactions as CSV."""
    from fastapi.responses import Response
    result = await db.execute(
        select(Transaction).where(Transaction.business_id == business.id).order_by(Transaction.date.desc())
    )
    txns = result.scalars().all()
    lines = ["date,description,amount,type,category,vat_amount,status"]
    for t in txns:
        lines.append(f"{t.date},{t.description},{t.amount},{t.type.value if hasattr(t.type,'value') else t.type},{t.category or ''},{t.vat_amount or 0},{t.status or ''}")
    return Response(
        content="\n".join(lines),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=taxsmart_transactions.csv"}
    )
