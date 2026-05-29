from django.conf import settings
from django.db import models


class AuditLog(models.Model):
	user = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='audit_logs',
		on_delete=models.SET_NULL,
		null=True,
		blank=True,
	)
	action = models.CharField(max_length=255)
	metadata = models.JSONField(default=dict, blank=True)
	timestamp = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-timestamp']

	def __str__(self) -> str:
		return f"{self.action} ({self.timestamp:%Y-%m-%d %H:%M})"
