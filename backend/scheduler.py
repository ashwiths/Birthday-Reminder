"""APScheduler daily birthday check job stub."""

from apscheduler.schedulers.background import BackgroundScheduler

scheduler = BackgroundScheduler()


def check_birthdays_job():
    """Placeholder for daily birthday check and reminder dispatch."""
    # TODO: Query upcoming/today birthdays and trigger notifier stubs
    pass


def init_scheduler(app=None):
    """Placeholder for registering and starting the daily scheduler."""
    # TODO: Add cron job using Config.SCHEDULER_HOUR / Config.SCHEDULER_MINUTE and start scheduler
    return scheduler
