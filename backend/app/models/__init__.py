"""All SQLAlchemy database models for TaxSmart GH."""
import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import (
    Column, String, Boolean, DateTime, Float, Integer, JSON,
    ForeignKey, Text, Enum, BigInteger, Index
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


def utcnow():
    return datetime.now(timezone.utc)


def gen_uuid():
    return str(uuid.uuid4())


# ─── Enums ───────────────────────────────────────────────────────────────────
class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    BUSINESS_OWNER = "business_owner"
    ACCOUNTANT = "accountant"
    VIEWER = "viewer"


class SubscriptionPlan(str, enum.Enum):
    FREE = "free"
    FREELANCER = "freelancer"
    PRO = "pro"
    ENTERPRISE = "enterprise"


class SubscriptionStatus(str, enum.Enum):
    ACTIVE = "active"
    TRIALING = "trialing"
    PAST_DUE = "past_due"
    CANCELLED = "cancelled"
    SUSPENDED = "suspended"


class TransactionType(str, enum.Enum):
    INCOME = "income"
    EXPENSE = "expense"
    TRANSFER = "transfer"


class FilingStatus(str, enum.Enum):
    DRAFT = "draft"
    DUE = "due"
    OVERDUE = "overdue"
    FILED = "filed"
    ACCEPTED = "accepted"
    REJECTED = "rejected"


class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    SUCCESS = "success"
    FAILED = "failed"
    REFUNDED = "refunded"
    PARTIAL_REFUND = "partial_refund"


class RefundStatus(str, enum.Enum):
    PENDING = "pending"
    SUPER_ADMIN_APPROVAL = "super_admin_approval"
    APPROVED = "approved"
    REJECTED = "rejected"
    PROCESSED = "processed"


# ─── Users ───────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    phone = Column(String(30))
    role = Column(Enum(UserRole), default=UserRole.BUSINESS_OWNER, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_email_verified = Column(Boolean, default=False, nullable=False)
    email_verification_token = Column(String(255))
    password_reset_token = Column(String(255))
    password_reset_expires = Column(DateTime(timezone=True))
    two_factor_enabled = Column(Boolean, default=False)
    two_factor_secret = Column(String(100))
    last_login = Column(DateTime(timezone=True))
    failed_login_attempts = Column(Integer, default=0)
    locked_until = Column(DateTime(timezone=True))
    avatar_url = Column(String(500))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    business = relationship("Business", back_populates="owner", uselist=False)
    transactions = relationship("Transaction", back_populates="user")
    audit_logs = relationship("AuditLog", back_populates="actor", foreign_keys="AuditLog.actor_id")


class AdminUser(Base):
    """Separate admin user table for segregation of duties."""
    __tablename__ = "admin_users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False, unique=True)
    is_super_admin = Column(Boolean, default=False, nullable=False)
    can_manage_users = Column(Boolean, default=True)
    can_manage_content = Column(Boolean, default=True)
    can_manage_payments = Column(Boolean, default=False)
    can_approve_refunds = Column(Boolean, default=False)  # Only super admin
    can_view_audit_logs = Column(Boolean, default=True)
    can_manage_tax_laws = Column(Boolean, default=False)
    department = Column(String(100))
    created_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


# ─── Business ─────────────────────────────────────────────────────────────────
class Business(Base):
    __tablename__ = "businesses"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    owner_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False, unique=True)
    name = Column(String(255), nullable=False)
    business_type = Column(String(100))  # sole_proprietor, partnership, limited, etc.
    tin = Column(String(50), unique=True, index=True)
    vat_number = Column(String(50))
    industry = Column(String(100))
    address = Column(Text)
    phone = Column(String(30))
    website = Column(String(255))
    fiscal_year_end = Column(String(10), default="12-31")
    vat_registered = Column(Boolean, default=False)
    vat_scheme = Column(String(50))  # standard, flat_rate
    applicable_taxes = Column(JSON, default=list)  # ["vat","paye","cit","wht"]
    logo_url = Column(String(500))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="business")
    subscription = relationship("Subscription", back_populates="business", uselist=False)
    employees = relationship("Employee", back_populates="business")
    transactions = relationship("Transaction", back_populates="business")


# ─── Subscriptions ───────────────────────────────────────────────────────────
class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False, unique=True)
    plan = Column(Enum(SubscriptionPlan), default=SubscriptionPlan.FREE, nullable=False)
    status = Column(Enum(SubscriptionStatus), default=SubscriptionStatus.TRIALING, nullable=False)
    paystack_customer_code = Column(String(100))
    paystack_subscription_code = Column(String(100))
    current_period_start = Column(DateTime(timezone=True))
    current_period_end = Column(DateTime(timezone=True))
    trial_end = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    business = relationship("Business", back_populates="subscription")
    payments = relationship("Payment", back_populates="subscription")


# ─── Payments ────────────────────────────────────────────────────────────────
class Payment(Base):
    __tablename__ = "payments"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    subscription_id = Column(UUID(as_uuid=False), ForeignKey("subscriptions.id"))
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False)
    amount = Column(Float, nullable=False)  # in GHS pesewas (* 100)
    currency = Column(String(10), default="GHS")
    status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING, nullable=False)
    paystack_reference = Column(String(100), unique=True, index=True)
    paystack_transaction_id = Column(String(100))
    payment_channel = Column(String(50))  # mobile_money, card, bank_transfer
    tx_metadata = Column(JSON, default=dict)
    description = Column(String(500))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    subscription = relationship("Subscription", back_populates="payments")
    refund_requests = relationship("RefundRequest", back_populates="payment")


# ─── Refund Requests (requires super admin approval) ─────────────────────────
class RefundRequest(Base):
    __tablename__ = "refund_requests"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    payment_id = Column(UUID(as_uuid=False), ForeignKey("payments.id"), nullable=False)
    requested_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(Enum(RefundStatus), default=RefundStatus.PENDING, nullable=False)
    # Super admin approval workflow
    reviewed_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    review_notes = Column(Text)
    reviewed_at = Column(DateTime(timezone=True))
    super_admin_approved_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    super_admin_approved_at = Column(DateTime(timezone=True))
    paystack_refund_id = Column(String(100))
    processed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    payment = relationship("Payment", back_populates="refund_requests")


# ─── Transactions ─────────────────────────────────────────────────────────────
class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    description = Column(String(500), nullable=False)
    amount = Column(Float, nullable=False)
    type = Column(Enum(TransactionType), nullable=False)
    category = Column(String(100))
    tax_category = Column(String(100))
    vat_applicable = Column(Boolean, default=False)
    vat_amount = Column(Float, default=0)
    wht_applicable = Column(Boolean, default=False)
    wht_amount = Column(Float, default=0)
    reference = Column(String(100))
    account = Column(String(100))
    status = Column(String(50), default="posted")  # posted, pending, reconciled, voided
    source = Column(String(50), default="manual")  # manual, import, bank_feed
    notes = Column(Text)
    documents = Column(JSON, default=list)  # list of document IDs
    accounting_entries = Column(JSON, default=dict)  # debit/credit entries
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    business = relationship("Business", back_populates="transactions")
    user = relationship("User", back_populates="transactions")

    __table_args__ = (
        Index("ix_transactions_business_date", "business_id", "date"),
    )


# ─── Employees ────────────────────────────────────────────────────────────────
class Employee(Base):
    __tablename__ = "employees"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False)
    name = Column(String(255), nullable=False)
    staff_id = Column(String(50))
    tin = Column(String(50))
    ssnit_number = Column(String(50))
    email = Column(String(255))
    phone = Column(String(30))
    bank_name = Column(String(100))
    bank_account = Column(String(50))
    basic_salary = Column(Float, nullable=False)
    employment_type = Column(String(50), default="full_time")
    start_date = Column(DateTime(timezone=True))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    business = relationship("Business", back_populates="employees")


# ─── Tax Filings ──────────────────────────────────────────────────────────────
class TaxFiling(Base):
    __tablename__ = "tax_filings"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False, index=True)
    tax_type = Column(String(50), nullable=False)  # VAT, PAYE, CIT, WHT
    period = Column(String(50), nullable=False)  # e.g. "Q1 2025"
    period_start = Column(DateTime(timezone=True))
    period_end = Column(DateTime(timezone=True))
    due_date = Column(DateTime(timezone=True), nullable=False)
    status = Column(Enum(FilingStatus), default=FilingStatus.DUE, nullable=False)
    calculated_data = Column(JSON, default=dict)  # aggregated tax figures
    form_data = Column(JSON, default=dict)  # GRA form fields
    penalty_amount = Column(Float, default=0)
    interest_amount = Column(Float, default=0)
    total_payable = Column(Float, default=0)
    gra_reference = Column(String(100))
    gra_receipt_url = Column(String(500))
    submitted_at = Column(DateTime(timezone=True))
    submitted_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    documents = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


# ─── Documents / Tax File ─────────────────────────────────────────────────────
class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"), nullable=False)
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50))
    file_size = Column(BigInteger)
    document_type = Column(String(100))  # invoice, receipt, contract, gra_notice
    linked_transaction_id = Column(UUID(as_uuid=False), ForeignKey("transactions.id"))
    linked_filing_id = Column(UUID(as_uuid=False), ForeignKey("tax_filings.id"))
    tax_period = Column(String(50))
    ocr_extracted_data = Column(JSON)  # Auto-extracted via OCR
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


# ─── AI Chat History ─────────────────────────────────────────────────────────
class AIChatSession(Base):
    __tablename__ = "ai_chat_sessions"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    business_id = Column(UUID(as_uuid=False), ForeignKey("businesses.id"))
    title = Column(String(255))
    messages = Column(JSON, default=list)  # [{role, content, timestamp}]
    is_document_draft = Column(Boolean, default=False)
    draft_document = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


# ─── Audit Logs (IMMUTABLE) ───────────────────────────────────────────────────
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    actor_id = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    actor_email = Column(String(255))
    actor_role = Column(String(50), nullable=False)
    action = Column(String(200), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100))
    details = Column(JSON, default=dict)
    ip_address = Column(String(50))
    user_agent = Column(String(500))
    status = Column(String(20), default="success")
    previous_hash = Column(String(64), nullable=False)  # Hash chain
    hash = Column(String(64), nullable=False, unique=True)  # SHA-256 of entry
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    actor = relationship("User", foreign_keys=[actor_id], back_populates="audit_logs")

    __table_args__ = (
        Index("ix_audit_logs_actor", "actor_id"),
        Index("ix_audit_logs_action", "action"),
        Index("ix_audit_logs_created_at", "created_at"),
    )


# ─── CMS - Dynamic Content ───────────────────────────────────────────────────
class CMSContent(Base):
    """Dynamic content controllable from admin panel."""
    __tablename__ = "cms_content"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    key = Column(String(100), unique=True, nullable=False)  # e.g. "hero_title"
    section = Column(String(100), nullable=False)  # "landing", "about", "contact", "footer"
    content_type = Column(String(50), default="text")  # text, html, image, video, json
    value = Column(Text)
    cms_metadata = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    updated_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SubscriptionPlanConfig(Base):
    """Admin-managed subscription plans."""
    __tablename__ = "subscription_plan_configs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    plan_key = Column(String(50), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    price_monthly = Column(Float, default=0)
    price_annual = Column(Float, default=0)
    currency = Column(String(10), default="GHS")
    features = Column(JSON, default=list)
    is_popular = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    paystack_plan_code_monthly = Column(String(100))
    paystack_plan_code_annual = Column(String(100))
    max_transactions = Column(Integer, default=-1)  # -1 = unlimited
    max_employees = Column(Integer, default=-1)
    max_users = Column(Integer, default=1)
    display_order = Column(Integer, default=0)
    updated_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Testimonial(Base):
    __tablename__ = "testimonials"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    role = Column(String(255))
    content = Column(Text, nullable=False)
    avatar_url = Column(String(500))
    rating = Column(Integer, default=5)
    is_active = Column(Boolean, default=True)
    display_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SiteAsset(Base):
    """Images, logos, videos uploaded via admin."""
    __tablename__ = "site_assets"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    key = Column(String(100), unique=True, nullable=False)  # "logo", "hero_image", etc.
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50))
    description = Column(String(255))
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Policy(Base):
    __tablename__ = "policies"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    type = Column(String(50), unique=True, nullable=False)  # "terms", "privacy", "cookie"
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)  # Rich HTML content
    version = Column(String(20), default="1.0")
    effective_date = Column(DateTime(timezone=True))
    updated_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    subject = Column(String(255))
    message = Column(Text, nullable=False)
    phone = Column(String(30))
    is_read = Column(Boolean, default=False)
    replied_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class TaxLawDocument(Base):
    """GRA standard documents uploaded by admin."""
    __tablename__ = "tax_law_documents"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(255), nullable=False)
    document_type = Column(String(100))  # act, regulation, guideline, form
    tax_type = Column(String(50))  # VAT, CIT, PAYE, WHT
    file_path = Column(String(500))
    extracted_content = Column(Text)  # Parsed/extracted text for AI training
    effective_date = Column(DateTime(timezone=True))
    is_active = Column(Boolean, default=True)
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="info")  # info, warning, error, success, tax
    is_read = Column(Boolean, default=False)
    action_url = Column(String(500))
    action_label = Column(String(100))
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class TaxRate(Base):
    """Dynamic tax rates — editable from admin panel, no code change needed."""
    __tablename__ = "tax_rates"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    key = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(100), nullable=False)  # VAT, CIT, PAYE, WHT, SSNIT, NHIL
    rate = Column(Float, nullable=False)
    unit = Column(String(20), default="percent")  # percent, fixed
    description = Column(Text)
    effective_date = Column(DateTime(timezone=True))
    expiry_date = Column(DateTime(timezone=True))
    is_active = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0)
    updated_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
