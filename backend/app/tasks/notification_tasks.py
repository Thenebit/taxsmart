"""Background notification tasks."""
from app.core.celery_app import celery_app
import structlog
logger = structlog.get_logger()

@celery_app.task
def send_deadline_reminders():
    """Send deadline reminder emails/SMS."""
    logger.info("sending_deadline_reminders")
