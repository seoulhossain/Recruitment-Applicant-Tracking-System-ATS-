from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Role, User


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
	list_display = ('name', 'code', 'created_at')
	search_fields = ('name', 'code')


@admin.register(User)
class CustomUserAdmin(UserAdmin):
	list_display = ('username', 'email', 'role', 'is_staff', 'is_active')
	list_filter = ('role', 'is_staff', 'is_active')
	fieldsets = UserAdmin.fieldsets + (
		('Role', {'fields': ('role',)}),
	)
