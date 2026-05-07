"""Users endpoint."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr

from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, validate_password_strength
from app.models import User
from app.api.v1.deps import get_current_user
from app.services.file_service import save_upload

router = APIRouter()


class UpdateProfileRequest(BaseModel):
    full_name: str | None = None
    phone: str | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
        "role": current_user.role,
        "avatar_url": current_user.avatar_url,
        "is_email_verified": current_user.is_email_verified,
        "two_factor_enabled": current_user.two_factor_enabled,
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
    }


@router.patch("/me")
async def update_profile(
    data: UpdateProfileRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if data.full_name:
        current_user.full_name = data.full_name
    if data.phone:
        current_user.phone = data.phone
    await db.commit()
    return {"message": "Profile updated"}


@router.post("/me/change-password")
async def change_password(
    data: ChangePasswordRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(400, "Current password is incorrect")
    if not validate_password_strength(data.new_password):
        raise HTTPException(400, "New password does not meet strength requirements")
    current_user.hashed_password = get_password_hash(data.new_password)
    await db.commit()
    return {"message": "Password changed successfully"}


@router.post("/me/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    path = await save_upload(file, subfolder="avatars")
    current_user.avatar_url = f"/uploads/{path}"
    await db.commit()
    return {"avatar_url": current_user.avatar_url}
