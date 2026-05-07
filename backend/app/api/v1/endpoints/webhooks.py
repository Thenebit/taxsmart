"""Paystack webhook handler — processes payment events securely."""
from fastapi import APIRouter, Request, HTTPException, Header, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import hashlib
import hmac
import json
import structlog

from app.core.database import get_db
from app.core.config import settings
from app.models import Payment, PaymentStatus

router = APIRouter()
logger = structlog.get_logger()


@router.post("/paystack")
async def paystack_webhook(
    request: Request,
    x_paystack_signature: str = Header(None),
    db: AsyncSession = Depends(get_db),
):
    """Verify and process Paystack webhook events."""
    body = await request.body()

    # Verify signature
    if not x_paystack_signature:
        raise HTTPException(status_code=401, detail="Missing signature")

    computed = hmac.new(
        settings.PAYSTACK_WEBHOOK_SECRET.encode(),
        body,
        hashlib.sha512,
    ).hexdigest()

    if not hmac.compare_digest(computed, x_paystack_signature):
        logger.warning("paystack_webhook_invalid_signature")
        raise HTTPException(status_code=401, detail="Invalid signature")

    event = json.loads(body)
    event_type = event.get("event")
    data = event.get("data", {})

    logger.info("paystack_webhook_received", event_type=event_type)

    if event_type == "charge.success":
        reference = data.get("reference")
        if reference:
            result = await db.execute(
                select(Payment).where(Payment.paystack_reference == reference)
            )
            payment = result.scalar_one_or_none()
            if payment and payment.status == PaymentStatus.PENDING:
                payment.status = PaymentStatus.SUCCESS
                payment.paystack_transaction_id = str(data.get("id", ""))
                payment.payment_channel = data.get("channel", "")
                from app.api.v1.endpoints.payments import _activate_subscription
                await _activate_subscription(db, payment)
                await db.commit()
                logger.info("payment_activated_via_webhook", reference=reference)

    elif event_type == "subscription.disable":
        # Handle subscription cancellation from Paystack
        sub_code = data.get("subscription_code")
        if sub_code:
            from app.models import Subscription, SubscriptionStatus
            result = await db.execute(
                select(Subscription).where(Subscription.paystack_subscription_code == sub_code)
            )
            sub = result.scalar_one_or_none()
            if sub:
                sub.status = SubscriptionStatus.CANCELLED
                await db.commit()

    return {"status": "ok"}
