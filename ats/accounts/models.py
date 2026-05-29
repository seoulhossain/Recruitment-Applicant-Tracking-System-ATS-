from django.contrib.auth.models import AbstractUser
from django.db import models


class Role(models.Model):
	name = models.CharField(max_length=50, unique=True)
	code = models.CharField(max_length=30, unique=True)
	description = models.TextField(blank=True)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ['name']

	def __str__(self) -> str:
		return self.name


class User(AbstractUser):
	email = models.EmailField(unique=True)
	role = models.ForeignKey(Role, null=True, blank=True, on_delete=models.SET_NULL)

	def __str__(self) -> str:
		return self.get_full_name() or self.username
