"""Celery application for async tasks."""
from celery import Celery
from celery.schedules import crontab
from app.core.config import settings

celery_app = Celery(
    "taxsmart",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["app.tasks.tax_tasks", "app.tasks.notification_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Africa/Accra",
    enable_utc=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
)

# Scheduled tasks
celery_app.conf.beat_schedule = {
    "check-tax-deadlines-daily": {
        "task": "app.tasks.tax_tasks.check_tax_deadlines",
        "schedule": crontab(hour=8, minute=0),  # 8 AM daily
    },
    "calculate-overdue-penalties": {
        "task": "app.tasks.tax_tasks.calculate_penalties",
        "schedule": crontab(hour=0, minute=0),  # Midnight daily
    },
    "send-deadline-reminders": {
        "task": "app.tasks.notification_tasks.send_deadline_reminders",
        "schedule": crontab(hour=9, minute=0, day_of_week="1-5"),  # Weekdays 9 AM
    },
}
