import logging

from celery import shared_task
from django.conf import settings

logger = logging.getLogger(__name__)


@shared_task
def scrape_internal_job_boards() -> int:
    urls = settings.INTERNAL_JOB_BOARD_URLS
    if not urls:
        logger.info('No internal job board URLs configured')
        return 0

    # Placeholder: integrate real scraping logic per internal API.
    logger.info('Scraping %s internal job boards', len(urls))
    return len(urls)
