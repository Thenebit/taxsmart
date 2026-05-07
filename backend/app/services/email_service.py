"""Email service using aiosmtplib."""
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import structlog
from app.core.config import settings

logger = structlog.get_logger()


async def send_email(to_email: str, subject: str, html_body: str):
    """Send email via SMTP."""
    if not settings.SMTP_USER:
        logger.warning("email_not_configured", to=to_email, subject=subject)
        return

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
        logger.info("email_sent", to=to_email, subject=subject)
    except Exception as e:
        logger.error("email_failed", to=to_email, error=str(e))


async def send_verification_email(email: str, name: str, token: str):
    link = f"{settings.FRONTEND_URL}/verify-email/{token}"
    await send_email(
        email,
        "Verify your TaxSmart GH email",
        f"""
        <div style="font-family:Manrope,sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f6f6f8;">
          <div style="background:white;border-radius:16px;padding:32px;">
            <div style="text-align:center;margin-bottom:24px;">
              <div style="background:#135bec;display:inline-block;padding:12px 16px;border-radius:12px;">
                <span style="color:white;font-size:20px;font-weight:900;">TAXSMART GH</span>
              </div>
            </div>
            <h2 style="color:#0f172a;">Welcome, {name}! 👋</h2>
            <p style="color:#64748b;">Thanks for signing up. Please verify your email address to activate your account.</p>
            <div style="text-align:center;margin:32px 0;">
              <a href="{link}" style="background:#135bec;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:16px;">
                Verify Email Address
              </a>
            </div>
            <p style="color:#94a3b8;font-size:12px;">This link expires in 24 hours. If you didn't create an account, please ignore this email.</p>
          </div>
        </div>
        """,
    )


async def send_password_reset_email(email: str, name: str, token: str):
    link = f"{settings.FRONTEND_URL}/reset-password/{token}"
    await send_email(
        email,
        "Reset your TaxSmart GH password",
        f"""
        <div style="font-family:Manrope,sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f6f6f8;">
          <div style="background:white;border-radius:16px;padding:32px;">
            <h2 style="color:#0f172a;">Reset your password</h2>
            <p style="color:#64748b;">Hi {name}, click the button below to reset your password.</p>
            <div style="text-align:center;margin:32px 0;">
              <a href="{link}" style="background:#135bec;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;">
                Reset Password
              </a>
            </div>
            <p style="color:#94a3b8;font-size:12px;">This link expires in 2 hours. If you didn't request this, please ignore.</p>
          </div>
        </div>
        """,
    )
