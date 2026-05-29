from django.contrib.auth.models import Group
from django.test import TestCase

from .constants import ROLE_RECRUITER
from .models import Role, User
from .permissions import ensure_role_groups


class RoleAssignmentTests(TestCase):
	def test_user_group_assignment(self) -> None:
		role = Role.objects.create(name='Recruiter', code=ROLE_RECRUITER)
		ensure_role_groups()

		user = User.objects.create_user(username='recruiter', email='r@example.com', role=role)
		group = Group.objects.get(name=ROLE_RECRUITER)

		self.assertIn(group, user.groups.all())
