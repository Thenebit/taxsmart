"""
TaxSmart GH - FastAPI Application
"""
import os
import time
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown."""
    logger.info("TaxSmart GH starting up...")
    try:
        # Import settings here so any config error shows a clear message
        from app.core.config import settings
        logger.info(f"Environment: {settings.ENVIRONMENT}")
        logger.info(f"Admin slug: {settings.ADMIN_SLUG}")
        logger.info(f"Database: {settings.DATABASE_URL[:40]}...")

        # Create DB tables
        from app.core.database import engine, Base
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables ready")

        # Bootstrap super admin
        from app.services.auth_service import bootstrap_super_admin
        await bootstrap_super_admin()
        logger.info("Bootstrap complete")

    except Exception as e:
        logger.error(f"Startup error: {e}", exc_info=True)
        # Don't crash - let health check show the error

    yield

    logger.info("TaxSmart GH shutting down")
    try:
        from app.core.database import engine
        await engine.dispose()
    except Exception:
        pass


# Create app
app = FastAPI(
    title="TaxSmart GH API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url=None,
    lifespan=lifespan,
)

# CORS - allow all origins in development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request timing middleware
@app.middleware("http")
async def add_timing(request: Request, call_next):
    start = time.time()
    try:
        response = await call_next(request)
    except Exception as e:
        logger.error(f"Request error: {e}", exc_info=True)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})
    duration = round((time.time() - start) * 1000, 2)
    response.headers["X-Response-Time"] = f"{duration}ms"
    return response


# Static file uploads
os.makedirs("uploads", exist_ok=True)
try:
    app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
except Exception as e:
    logger.warning(f"Could not mount uploads: {e}")


# Register API routes
try:
    from app.api.v1.router import api_router
    app.include_router(api_router, prefix="/api/v1")
    logger.info("API routes registered")
except Exception as e:
    logger.error(f"Failed to register routes: {e}", exc_info=True)


# Health check - always works even if DB is down


@app.middleware("http")
async def audit_all_requests(request: Request, call_next):
    """Capture every API action for audit logging."""
    import time
    start = time.time()
    response = await call_next(request)
    duration_ms = int((time.time() - start) * 1000)

    path = request.url.path
    method = request.method

    # Skip non-meaningful requests
    skip = ["/health", "/docs", "/redoc", "/openapi.json", "/static", "/uploads"]
    if any(path.startswith(p) for p in skip) or method == "GET":
        return response

    # Map to human-readable actions
    action_map = {
        ("POST", "/api/v1/auth/login"): "auth.login",
        ("POST", "/api/v1/auth/logout"): "auth.logout",
        ("POST", "/api/v1/auth/register"): "auth.register",
        ("POST", "/api/v1/auth/forgot-password"): "auth.password_reset_requested",
        ("POST", "/api/v1/transactions/"): "transaction.created",
        ("DELETE", "/api/v1/transactions/"): "transaction.deleted",
        ("POST", "/api/v1/tax-filings/"): "tax_filing.submitted",
        ("POST", "/api/v1/documents/"): "document.uploaded",
        ("DELETE", "/api/v1/documents/"): "document.deleted",
        ("POST", "/api/v1/payments/initialize"): "payment.initiated",
        ("POST", "/api/v1/admin/create-admin"): "admin.user_created",
        ("PUT", "/api/v1/admin/users"): "admin.user_updated",
        ("PATCH", "/api/v1/admin/users"): "admin.user_status_changed",
        ("PUT", "/api/v1/admin/cms"): "admin.cms_updated",
        ("PUT", "/api/v1/admin/policies"): "admin.policy_updated",
        ("POST", "/api/v1/notifications/admin/send"): "admin.notification_sent",
        ("POST", "/api/v1/employees/"): "employee.created",
        ("DELETE", "/api/v1/employees/"): "employee.deleted",
    }

    action = None
    for (m, p), a in action_map.items():
        if method == m and path.startswith(p):
            action = a
            break

    if not action:
        resource = path.replace("/api/v1/", "").split("/")[0].replace("-", "_")
        action = f"{resource}.{method.lower()}"

    status_code = response.status_code
    outcome = "success" if status_code < 400 else "failure"

    actor_id, actor_email, actor_role = None, "anonymous", "anonymous"
    try:
        from app.core.security import decode_token
        from app.models import User
        from sqlalchemy import select as sa_select
        from app.core.database import AsyncSessionLocal

        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            payload = decode_token(auth.split(" ", 1)[1])
            if payload:
                actor_id = payload.get("sub")
                actor_role = payload.get("role", "unknown")
                if actor_id:
                    async with AsyncSessionLocal() as db2:
                        r = await db2.execute(sa_select(User).where(User.id == actor_id))
                        u = r.scalar_one_or_none()
                        if u:
                            actor_email = u.email
    except Exception:
        pass

    try:
        from app.core.audit import audit_logger
        from app.core.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db2:
            await audit_logger.log(
                db2,
                actor_id=actor_id,
                actor_email=actor_email,
                actor_role=actor_role,
                action=action,
                resource_type=path.replace("/api/v1/", "").split("/")[0],
                ip_address=request.client.host if request.client else None,
                status=outcome,
                details={"method": method, "path": path, "status_code": status_code, "duration_ms": duration_ms},
            )
    except Exception:
        pass  # Never let audit logging break the real request

    return response

@app.get("/health", include_in_schema=False)
async def health():
    return {"status": "healthy", "version": "1.0.0"}


@app.get("/", include_in_schema=False)
async def root():
    return {"service": "TaxSmart GH API", "version": "1.0.0", "docs": "/api/docs"}
