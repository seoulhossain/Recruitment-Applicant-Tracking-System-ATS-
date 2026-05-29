from django.conf import settings
from django.db import models

from applications.models import Application


class Interview(models.Model):
	class Status(models.TextChoices):
		SCHEDULED = 'scheduled', 'Scheduled'
		COMPLETED = 'completed', 'Completed'
		CANCELED = 'canceled', 'Canceled'

	application = models.ForeignKey(
		Application,
		related_name='interviews',
		on_delete=models.CASCADE,
	)
	interviewer = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='interviews_as_interviewer',
		on_delete=models.PROTECT,
	)
	scheduler = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='interviews_scheduled',
		on_delete=models.PROTECT,
	)
	scheduled_at = models.DateTimeField()
	duration_minutes = models.PositiveIntegerField(default=60)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.SCHEDULED)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ['-scheduled_at']

	def __str__(self) -> str:
		return f"Interview {self.id} ({self.application_id})"


class Feedback(models.Model):
	interview = models.ForeignKey(
		Interview,
		related_name='feedback_entries',
		on_delete=models.CASCADE,
	)
	comments = models.TextField()
	rating = models.PositiveSmallIntegerField()
	created_by = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='feedback_authored',
		on_delete=models.PROTECT,
	)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self) -> str:
		return f"Feedback {self.id}"
