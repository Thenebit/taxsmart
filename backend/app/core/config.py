"""Application configuration - all settings from environment variables."""
from pydantic_settings import BaseSettings
from typing import List
from functools import lru_cache
import secrets


class Settings(BaseSettings):
    # ─── App ──────────────────────────────────────────────────────────────
    APP_NAME: str = "TaxSmart GH"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    ADMIN_SLUG: str = "txsmrt-gh-mgmt"

    # ─── Security ─────────────────────────────────────────────────────────
    SECRET_KEY: str = "CHANGE_ME_" + secrets.token_hex(32)
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ─── Database ─────────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://taxsmart:taxsmart@db:5432/taxsmart_gh"
    POSTGRES_DB: str = "taxsmart_gh"
    POSTGRES_USER: str = "taxsmart"
    POSTGRES_PASSWORD: str = "taxsmart"

    # ─── Redis ────────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://:redis@redis:6379/0"
    REDIS_PASSWORD: str = "redis"

    # ─── Super Admin Bootstrap ────────────────────────────────────────────
    SUPER_ADMIN_EMAIL: str = "admin@taxsmartgh.com"
    SUPER_ADMIN_PASSWORD: str = "Admin@2026!TaxSmart#"

    # ─── Paystack ─────────────────────────────────────────────────────────
    PAYSTACK_PUBLIC_KEY: str = ""
    PAYSTACK_SECRET_KEY: str = ""
    PAYSTACK_WEBHOOK_SECRET: str = ""

    # ─── OpenAI ───────────────────────────────────────────────────────────
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    AI_MAX_TOKENS: int = 2000
    AI_ENFORCE_GHANA_TAX_ONLY: bool = True
    AI_SYSTEM_PROMPT: str = (
        "You are TaxMate, the AI Tax Consultant for TaxSmart GH. "
        "You ONLY answer questions strictly related to Ghana taxation, GRA regulations, "
        "Ghana Revenue Authority procedures, Ghana accounting standards, SSNIT, VAT, PAYE, "
        "CIT, WHT, and financial compliance in Ghana. "
        "You MUST refuse any question not related to Ghana tax or accounting. "
        "Always cite relevant Ghana tax law (e.g. Income Tax Act 2015, VAT Act) when applicable. "
        "Be professional, accurate, and helpful."
    )

    # ─── Email ────────────────────────────────────────────────────────────
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_NAME: str = "TaxSmart GH"
    SMTP_FROM_EMAIL: str = "noreply@taxsmartgh.com"

    # ─── Files ────────────────────────────────────────────────────────────
    MAX_UPLOAD_SIZE_MB: int = 50
    ALLOWED_FILE_TYPES: str = "pdf,jpg,jpeg,png,xlsx,xls,csv,doc,docx,mp4,webm"
    UPLOAD_DIR: str = "uploads"

    # ─── Rate Limiting ────────────────────────────────────────────────────
    RATE_LIMIT_PER_MINUTE: int = 60
    AUTH_RATE_LIMIT_PER_MINUTE: int = 10

    # ─── CORS / Frontend ──────────────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost"
    VITE_API_URL: str = "http://localhost/api/v1"

    # ─── Google Calendar ──────────────────────────────────────────────────
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = ""

    # ─── SMS ──────────────────────────────────────────────────────────────
    TERMII_API_KEY: str = ""
    TERMII_SENDER_ID: str = "TaxSmartGH"

    @property
    def ALLOWED_ORIGINS(self) -> List[str]:
        return [
            self.FRONTEND_URL,
            "http://localhost",
            "http://localhost:5173",
            "http://localhost:3000",
            "http://127.0.0.1",
        ]

    @property
    def ALLOWED_FILE_EXTENSIONS(self) -> List[str]:
        return [f".{ext.strip()}" for ext in self.ALLOWED_FILE_TYPES.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "ignore"   # ignore unknown env vars instead of crashing


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
