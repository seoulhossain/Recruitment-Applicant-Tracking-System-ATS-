from django.utils import timezone

from .models import Notification


def notify(user, message: str) -> Notification:
    return Notification.objects.create(user=user, message=message, status=Notification.Status.UNREAD)
