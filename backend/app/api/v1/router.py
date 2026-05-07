"""Main API v1 router — registers all endpoint modules."""
from fastapi import APIRouter

from app.api.v1.endpoints import (
    tax_rates,
    auth,
    users,
    business,
    transactions,
    tax_filing,
    employees,
    payments,
    refunds,
    ai_consultant,
    documents,
    reports,
    notifications,
    health_check,
    education,
    community,
    cms,
    admin,
    integrations,
    audit_logs,
    webhooks,
)

api_router = APIRouter()

# ─── Public endpoints ────────────────────────────────────────────────────────
api_router.include_router(auth.router,         prefix="/auth",         tags=["Authentication"])
api_router.include_router(webhooks.router,     prefix="/webhooks",     tags=["Webhooks"])
api_router.include_router(cms.router,          prefix="/cms",          tags=["CMS - Public"])
api_router.include_router(tax_rates.router,     prefix="/tax-rates",    tags=["Tax Rates"])

# ─── Authenticated user endpoints ────────────────────────────────────────────
api_router.include_router(users.router,        prefix="/users",        tags=["Users"])
api_router.include_router(business.router,     prefix="/business",     tags=["Business"])
api_router.include_router(transactions.router, prefix="/transactions", tags=["Transactions"])
api_router.include_router(tax_filing.router,   prefix="/tax",          tags=["Tax Filing"])
api_router.include_router(employees.router,    prefix="/employees",    tags=["Employees"])
api_router.include_router(payments.router,     prefix="/payments",     tags=["Payments"])
api_router.include_router(ai_consultant.router,prefix="/ai",           tags=["AI Consultant"])
api_router.include_router(documents.router,    prefix="/documents",    tags=["Documents"])
api_router.include_router(reports.router,      prefix="/reports",      tags=["Reports"])
api_router.include_router(notifications.router,prefix="/notifications",tags=["Notifications"])
api_router.include_router(health_check.router, prefix="/health-check", tags=["Health Check"])
api_router.include_router(education.router,    prefix="/education",    tags=["Education"])
api_router.include_router(community.router,    prefix="/community",    tags=["Community"])
api_router.include_router(integrations.router, prefix="/integrations", tags=["Integrations"])

# ─── Admin-only endpoints ─────────────────────────────────────────────────────
api_router.include_router(admin.router,        prefix="/admin",        tags=["Admin"])
api_router.include_router(audit_logs.router,   prefix="/audit",        tags=["Audit Logs"])
api_router.include_router(refunds.router,      prefix="/refunds",      tags=["Refunds"])
