import logging

from celery import shared_task
from django.core.mail import send_mail

from applications.models import Application
from audit.utils import log_action

logger = logging.getLogger(__name__)


@shared_task
def send_bulk_rejections(application_ids: list[int]) -> int:
    applications = Application.objects.filter(id__in=application_ids)
    count = 0
    for application in applications:
        candidate = application.candidate
        if not candidate.email:
            continue
        send_mail(
            subject='Application Update',
            message='Thank you for applying. We will not be moving forward at this time.',
            from_email=None,
            recipient_list=[candidate.email],
            fail_silently=True,
        )
        log_action(candidate, 'rejection_email_sent', {'application_id': application.id})
        count += 1
    logger.info('Sent %s rejection emails', count)
    return count
