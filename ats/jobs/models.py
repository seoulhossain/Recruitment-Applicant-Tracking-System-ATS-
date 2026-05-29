from django.conf import settings
from django.db import models


class Job(models.Model):
	class Status(models.TextChoices):
		DRAFT = 'draft', 'Draft'
		OPEN = 'open', 'Open'
		CLOSED = 'closed', 'Closed'

	title = models.CharField(max_length=200)
	description = models.TextField()
	requirements = models.TextField()
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
	created_by = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='jobs_created',
		on_delete=models.PROTECT,
	)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self) -> str:
		return self.title
