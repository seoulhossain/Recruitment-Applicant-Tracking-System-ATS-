from django.db.models.signals import post_save
from django.dispatch import receiver

from applications.models import Application
from applications.services import update_application_status

from .models import Interview


@receiver(post_save, sender=Interview)
def auto_progress_application(sender, instance: Interview, **kwargs) -> None:
    if instance.status == Interview.Status.COMPLETED:
        application = instance.application
        if application.status != Application.Status.REVIEWED:
            update_application_status(application, Application.Status.REVIEWED, instance.interviewer)
