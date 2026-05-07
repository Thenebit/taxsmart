"""Employees endpoint."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models import Employee, Business
from app.api.v1.deps import get_current_business

router = APIRouter()

@router.get("/")
async def list_employees(db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    result = await db.execute(select(Employee).where(Employee.business_id == business.id, Employee.is_active == True))
    return [{"id": str(e.id), "name": e.name, "staff_id": e.staff_id, "tin": e.tin, "basic_salary": e.basic_salary, "employment_type": e.employment_type} for e in result.scalars().all()]

@router.post("/", status_code=201)
async def create_employee(data: dict, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    emp = Employee(business_id=business.id, **{k: v for k, v in data.items() if k != "id"})
    db.add(emp); await db.commit()
    return {"id": str(emp.id), "message": "Employee created"}

@router.put("/{emp_id}")
async def update_employee(emp_id: str, data: dict, db: AsyncSession = Depends(get_db), business: Business = Depends(get_current_business)):
    result = await db.execute(select(Employee).where(Employee.id == emp_id, Employee.business_id == business.id))
    emp = result.scalar_one_or_none()
    if not emp: raise HTTPException(404, "Not found")
    for k, v in data.items():
        if hasattr(emp, k) and k not in ["id", "business_id"]: setattr(emp, k, v)
    await db.commit()
    return {"message": "Updated"}
