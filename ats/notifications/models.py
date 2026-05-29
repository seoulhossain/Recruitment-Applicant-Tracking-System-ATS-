from django.conf import settings
from django.db import models


class Notification(models.Model):
	class Status(models.TextChoices):
		UNREAD = 'unread', 'Unread'
		READ = 'read', 'Read'

	user = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='notifications',
		on_delete=models.CASCADE,
	)
	message = models.TextField()
	status = models.CharField(max_length=10, choices=Status.choices, default=Status.UNREAD)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self) -> str:
		return f"Notification {self.id}"
