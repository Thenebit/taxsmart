"""integrations endpoint stub."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models import User

router = APIRouter()

@router.get("/")
async def list_integrations(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    return []
