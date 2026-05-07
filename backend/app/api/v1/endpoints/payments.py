"""Paystack payment integration — initialize, verify, webhooks."""
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
import httpx
import hashlib
import hmac
import json
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.config import settings
from app.core.audit import audit_logger
from app.models import Payment, Subscription, Business, PaymentStatus, SubscriptionStatus
from app.api.v1.deps import get_current_user, get_current_business
from app.models import User

router = APIRouter()

PAYSTACK_BASE = "https://api.paystack.co"


async def paystack_request(method: str, path: str, data: dict = None) -> dict:
    """Make authenticated Paystack API request."""
    async with httpx.AsyncClient() as client:
        headers = {
            "Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}",
            "Content-Type": "application/json",
        }
        url = f"{PAYSTACK_BASE}{path}"
        if method == "GET":
            response = await client.get(url, headers=headers)
        else:
            response = await client.post(url, headers=headers, json=data)
        
        if response.status_code not in [200, 201]:
            raise HTTPException(status_code=400, detail=f"Paystack error: {response.text}")
        return response.json()


class InitializePaymentRequest(BaseModel):
    plan_key: str
    billing: str = "monthly"  # monthly or annual
    callback_url: str | None = None


@router.post("/initialize")
async def initialize_payment(
    data: InitializePaymentRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """Initialize a Paystack payment session."""
    from app.models import SubscriptionPlanConfig
    
    # Get plan config from DB (admin-managed)
    plan_result = await db.execute(
        select(SubscriptionPlanConfig).where(
            SubscriptionPlanConfig.plan_key == data.plan_key,
            SubscriptionPlanConfig.is_active == True,
        )
    )
    plan = plan_result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    amount_ghs = plan.price_annual if data.billing == "annual" else plan.price_monthly
    amount_pesewas = int(amount_ghs * 100)  # Paystack uses smallest currency unit

    import secrets
    reference = f"TXGH-{secrets.token_hex(8).upper()}"

    # Create pending payment record
    payment = Payment(
        business_id=business.id,
        amount=amount_pesewas,
        status=PaymentStatus.PENDING,
        paystack_reference=reference,
        description=f"{plan.name} - {data.billing}",
        tx_metadata={"plan_key": data.plan_key, "billing": data.billing},
    )
    db.add(payment)
    await db.commit()

    # Initialize with Paystack
    response = await paystack_request("POST", "/transaction/initialize", {
        "email": current_user.email,
        "amount": amount_pesewas,
        "reference": reference,
        "currency": "GHS",
        "callback_url": data.callback_url or f"{settings.FRONTEND_URL}/payment/verify",
        "tx_metadata": {
            "business_id": str(business.id),
            "plan_key": data.plan_key,
            "billing": data.billing,
            "payment_id": str(payment.id),
        },
    })

    await audit_logger.log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="payment.initialized",
        resource_type="payment",
        resource_id=payment.id,
        details={"plan": data.plan_key, "amount": amount_ghs, "billing": data.billing},
        ip_address=request.client.host if request.client else None,
    )

    return {
        "authorization_url": response["data"]["authorization_url"],
        "reference": reference,
        "access_code": response["data"]["access_code"],
    }


@router.get("/verify/{reference}")
async def verify_payment(
    reference: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Verify payment after redirect from Paystack."""
    result = await db.execute(
        select(Payment).where(Payment.paystack_reference == reference)
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # Verify with Paystack
    response = await paystack_request("GET", f"/transaction/verify/{reference}")
    ps_data = response["data"]

    if ps_data["status"] == "success":
        payment.status = PaymentStatus.SUCCESS
        payment.paystack_transaction_id = str(ps_data.get("id", ""))
        payment.payment_channel = ps_data.get("channel", "")

        # Update subscription
        await _activate_subscription(db, payment)
        await db.commit()

        return {"status": "success", "message": "Payment verified and subscription activated"}
    else:
        payment.status = PaymentStatus.FAILED
        await db.commit()
        raise HTTPException(status_code=400, detail=f"Payment {ps_data['status']}")


async def _activate_subscription(db: AsyncSession, payment: Payment):
    """Activate business subscription after successful payment."""
    from datetime import timedelta
    from app.models import SubscriptionPlanConfig

    plan_key = (payment.tx_metadata or {}).get("plan_key")
    billing = (payment.tx_metadata or {}).get("billing", "monthly")

    plan_result = await db.execute(
        select(SubscriptionPlanConfig).where(SubscriptionPlanConfig.plan_key == plan_key)
    )
    plan = plan_result.scalar_one_or_none()

    sub_result = await db.execute(
        select(Subscription).where(Subscription.business_id == payment.business_id)
    )
    subscription = sub_result.scalar_one_or_none()

    if subscription and plan:
        now = datetime.now(timezone.utc)
        days = 365 if billing == "annual" else 30
        subscription.plan = plan_key
        subscription.status = SubscriptionStatus.ACTIVE
        subscription.current_period_start = now
        subscription.current_period_end = now + timedelta(days=days)
        payment.subscription_id = subscription.id


@router.get("/history")
async def payment_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """Get payment history for business."""
    result = await db.execute(
        select(Payment)
        .where(Payment.business_id == business.id)
        .order_by(Payment.created_at.desc())
    )
    payments = result.scalars().all()
    return [
        {
            "id": str(p.id),
            "amount": p.amount / 100,
            "status": p.status,
            "description": p.description,
            "payment_channel": p.payment_channel,
            "reference": p.paystack_reference,
            "created_at": p.created_at.isoformat(),
        }
        for p in payments
    ]


class GuestPaymentRequest(BaseModel):
    plan_key: str
    billing: str = "monthly"
    email: str
    callback_url: str | None = None


@router.post("/initialize-guest")
async def initialize_guest_payment(
    data: GuestPaymentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Initialize payment for a newly registered user (called right after register).
    User already exists in DB at this point.
    """
    from app.models import SubscriptionPlanConfig, Business

    plan_result = await db.execute(
        select(SubscriptionPlanConfig).where(SubscriptionPlanConfig.plan_key == data.plan_key)
    )
    plan = plan_result.scalar_one_or_none()
    if not plan:
        raise HTTPException(404, "Plan not found")

    business_result = await db.execute(select(Business).where(Business.owner_id == current_user.id))
    business = business_result.scalar_one_or_none()
    if not business:
        raise HTTPException(404, "Business not found")

    amount_ghs = plan.price_annual if data.billing == "annual" else plan.price_monthly
    amount_pesewas = int(amount_ghs * 100)

    import secrets
    reference = f"TXGH-{secrets.token_hex(8).upper()}"

    payment = Payment(
        business_id=business.id,
        amount=amount_pesewas,
        status=PaymentStatus.PENDING,
        paystack_reference=reference,
        description=f"{plan.name} - {data.billing}",
        tx_metadata={"plan_key": data.plan_key, "billing": data.billing},
    )
    db.add(payment)
    await db.commit()

    response = await paystack_request("POST", "/transaction/initialize", {
        "email": current_user.email,
        "amount": amount_pesewas,
        "reference": reference,
        "currency": "GHS",
        "callback_url": data.callback_url or f"{settings.FRONTEND_URL}/payment/verify",
    })

    return {
        "authorization_url": response["data"]["authorization_url"],
        "reference": reference,
    }
