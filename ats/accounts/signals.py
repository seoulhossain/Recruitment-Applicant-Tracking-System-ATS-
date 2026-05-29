from django.contrib.auth.models import Group
from django.db import connection
from django.db.models.signals import post_migrate, post_save
from django.dispatch import receiver

from .constants import ROLE_CHOICES
from .models import Role, User
from .permissions import ensure_role_groups


def _table_exists(table_name: str) -> bool:
    return table_name in connection.introspection.table_names()


@receiver(post_migrate)
def create_default_roles(sender, **kwargs) -> None:
    if not _table_exists(Role._meta.db_table):
        return
    for code, name in ROLE_CHOICES:
        Role.objects.get_or_create(code=code, defaults={'name': name})
    if (
        _table_exists('auth_group')
        and _table_exists('auth_permission')
        and _table_exists(Group.permissions.through._meta.db_table)
    ):
        ensure_role_groups()


@receiver(post_save, sender=User)
def assign_user_group(sender, instance: User, **kwargs) -> None:
    if not instance.role_id:
        return
    if not _table_exists(instance.groups.through._meta.db_table):
        return
    if not _table_exists('auth_group'):
        return

    instance.groups.clear()
    group = Group.objects.filter(name=instance.role.code).first()
    if group:
        instance.groups.add(group)
