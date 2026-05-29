from django.conf import settings
from django.db import models

from jobs.models import Job


class Resume(models.Model):
	candidate = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='resumes',
		on_delete=models.CASCADE,
	)
	file = models.FileField(upload_to='resumes/')
	extracted_keywords = models.JSONField(default=list, blank=True)
	created_at = models.DateTimeField(auto_now_add=True)

	def __str__(self) -> str:
		return f"Resume {self.id} ({self.candidate_id})"


class Application(models.Model):
	class Status(models.TextChoices):
		SUBMITTED = 'submitted', 'Submitted'
		SHORTLISTED = 'shortlisted', 'Shortlisted'
		INTERVIEWING = 'interviewing', 'Interviewing'
		REVIEWED = 'reviewed', 'Reviewed'
		REJECTED = 'rejected', 'Rejected'
		WITHDRAWN = 'withdrawn', 'Withdrawn'
		HIRED = 'hired', 'Hired'

	candidate = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		related_name='applications',
		on_delete=models.CASCADE,
	)
	job = models.ForeignKey(Job, related_name='applications', on_delete=models.CASCADE)
	resume = models.ForeignKey(Resume, null=True, blank=True, on_delete=models.SET_NULL)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.SUBMITTED)
	submission_date = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)
	withdrawn_at = models.DateTimeField(null=True, blank=True)

	class Meta:
		constraints = [
			models.UniqueConstraint(fields=['candidate', 'job'], name='unique_candidate_job'),
		]
		ordering = ['-submission_date']

	def __str__(self) -> str:
		return f"{self.candidate_id} -> {self.job_id}"
