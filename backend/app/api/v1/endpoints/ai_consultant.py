"""AI Tax Consultant endpoint — Ghana tax ONLY, enforced server-side."""
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List
import openai
import structlog

from app.core.database import get_db
from app.core.config import settings
from app.core.audit import audit_logger
from app.models import User, AIChatSession, Business
from app.api.v1.deps import get_current_user, get_current_business

router = APIRouter()
logger = structlog.get_logger()


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    session_id: str | None = None
    request_type: str = "chat"  # "chat" or "draft_letter"
    draft_context: dict | None = None


class ChatResponse(BaseModel):
    response: str
    session_id: str
    is_draft: bool = False


@router.post("/chat", response_model=ChatResponse)
async def ai_chat(
    data: ChatRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """
    AI Tax Consultant — ONLY answers Ghana tax questions.
    System prompt is enforced server-side; clients cannot override it.
    """
    if not settings.OPENAI_API_KEY:
        raise HTTPException(status_code=503, detail="AI service not configured")

    # Build message history with ENFORCED system prompt (cannot be bypassed)
    messages = [
        {
            "role": "system",
            "content": settings.AI_SYSTEM_PROMPT + (
                f"\n\nBusiness context: Industry: {business.industry or 'General'}, "
                f"VAT registered: {business.vat_registered}, "
                f"Applicable taxes: {', '.join(business.applicable_taxes or [])}."
                if business else ""
            ),
        }
    ]

    # Add conversation history (last 10 messages to manage tokens)
    for msg in data.messages[-10:]:
        if msg.role in ["user", "assistant"]:
            messages.append({"role": msg.role, "content": msg.content})

    # If draft letter requested, add special instruction
    if data.request_type == "draft_letter" and data.draft_context:
        ctx = data.draft_context
        messages.append({
            "role": "user",
            "content": (
                f"Please draft a formal letter to the Ghana Revenue Authority (GRA) regarding: "
                f"{ctx.get('purpose', 'tax matter')}. "
                f"Tax period: {ctx.get('period', 'N/A')}. "
                f"Amount in dispute: GHS {ctx.get('amount', 'N/A')}. "
                f"Additional details: {ctx.get('details', '')}. "
                f"Business name: {business.name}. TIN: {business.tin or 'N/A'}. "
                "Format as a professional business letter."
            ),
        })

    try:
        client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=messages,
            max_tokens=settings.AI_MAX_TOKENS,
            temperature=0.3,  # Low temperature for factual tax responses
        )
        ai_response = response.choices[0].message.content
    except openai.RateLimitError:
        raise HTTPException(status_code=429, detail="AI service rate limit reached. Please try again.")
    except openai.APIError as e:
        logger.error("openai_error", error=str(e))
        raise HTTPException(status_code=503, detail="AI service temporarily unavailable")

    # Save session to DB
    session_id = data.session_id
    if session_id:
        result = await db.execute(
            select(AIChatSession).where(
                AIChatSession.id == session_id,
                AIChatSession.user_id == current_user.id,
            )
        )
        session = result.scalar_one_or_none()
    else:
        session = None

    if not session:
        session = AIChatSession(
            user_id=current_user.id,
            business_id=business.id if business else None,
            is_document_draft=data.request_type == "draft_letter",
        )
        db.add(session)
        await db.flush()

    # Append messages to session
    session_messages = session.messages or []
    for msg in data.messages[-3:]:  # Save last few user messages
        session_messages.append({"role": msg.role, "content": msg.content})
    session_messages.append({"role": "assistant", "content": ai_response})
    session.messages = session_messages
    if data.request_type == "draft_letter":
        session.draft_document = ai_response

    await db.commit()

    # Audit AI usage
    await audit_logger.log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="ai.query",
        resource_type="ai_session",
        resource_id=session.id,
        details={"request_type": data.request_type, "message_count": len(data.messages)},
        ip_address=request.client.host if request.client else None,
    )

    return ChatResponse(
        response=ai_response,
        session_id=str(session.id),
        is_draft=data.request_type == "draft_letter",
    )


@router.get("/sessions")
async def get_chat_sessions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(AIChatSession)
        .where(AIChatSession.user_id == current_user.id)
        .order_by(AIChatSession.updated_at.desc())
        .limit(20)
    )
    sessions = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "title": s.title or "Tax Consultation",
            "is_document_draft": s.is_document_draft,
            "created_at": s.created_at.isoformat(),
            "updated_at": s.updated_at.isoformat() if s.updated_at else None,
        }
        for s in sessions
    ]


@router.get("/sessions/{session_id}")
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(AIChatSession).where(
            AIChatSession.id == session_id,
            AIChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "id": str(session.id),
        "messages": session.messages or [],
        "draft_document": session.draft_document,
        "is_document_draft": session.is_document_draft,
    }
