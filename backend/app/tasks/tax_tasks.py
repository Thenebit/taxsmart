"""Background tax tasks."""
from app.core.celery_app import celery_app
import structlog
logger = structlog.get_logger()

@celery_app.task
def check_tax_deadlines():
    """Check for upcoming tax deadlines and create notifications."""
    logger.info("checking_tax_deadlines")

@celery_app.task
def calculate_penalties():
    """Calculate penalties for overdue filings."""
    logger.info("calculating_penalties")
