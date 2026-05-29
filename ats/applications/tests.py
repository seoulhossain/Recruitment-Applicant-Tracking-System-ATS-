from django.contrib.auth import get_user_model
from django.test import TestCase

from jobs.models import Job

from .keywords import extract_keywords
from .services import submit_application

User = get_user_model()


class ApplicationServiceTests(TestCase):
	def setUp(self) -> None:
		self.user = User.objects.create_user(username='candidate', email='c@example.com')
		self.job = Job.objects.create(
			title='Backend Developer',
			description='Build APIs',
			requirements='Python Django',
			status=Job.Status.OPEN,
			created_by=self.user,
		)

	def test_extract_keywords(self) -> None:
		keywords = extract_keywords('Python Django REST APIs')
		self.assertIn('python', keywords)
		self.assertIn('django', keywords)

	def test_submit_application(self) -> None:
		application = submit_application(self.user, self.job, None)
		self.assertEqual(application.job, self.job)
		self.assertEqual(application.candidate, self.user)
