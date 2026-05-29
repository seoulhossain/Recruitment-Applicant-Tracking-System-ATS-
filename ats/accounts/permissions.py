from __future__ import annotations

from typing import Iterable

from django.contrib.auth.models import Group, Permission
from django.db import transaction

from .constants import (
    ROLE_ADMIN,
    ROLE_CANDIDATE,
    ROLE_HIRING_MANAGER,
    ROLE_RECRUITER,
)

ROLE_PERMISSIONS: dict[str, list[str]] = {
    ROLE_RECRUITER: [
        'jobs.add_job',
        'jobs.change_job',
        'jobs.delete_job',
        'jobs.view_job',
        'applications.view_application',
        'applications.change_application',
        'applications.add_resume',
        'applications.view_resume',
        'interviews.add_interview',
        'interviews.change_interview',
        'interviews.view_interview',
        'interviews.view_feedback',
        'notifications.add_notification',
        'notifications.view_notification',
        'notifications.change_notification',
    ],
    ROLE_HIRING_MANAGER: [
        'jobs.view_job',
        'applications.view_application',
        'interviews.view_interview',
        'interviews.add_feedback',
        'interviews.view_feedback',
        'notifications.view_notification',
        'notifications.change_notification',
    ],
    ROLE_CANDIDATE: [
        'jobs.view_job',
        'applications.add_application',
        'applications.view_application',
        'applications.change_application',
        'applications.add_resume',
        'applications.view_resume',
        'notifications.view_notification',
        'notifications.change_notification',
    ],
}


def _resolve_permissions(permission_labels: Iterable[str]) -> list[Permission]:
    permissions: list[Permission] = []
    for label in permission_labels:
        try:
            app_label, codename = label.split('.', 1)
        except ValueError:
            continue
        permission = Permission.objects.filter(
            content_type__app_label=app_label,
            codename=codename,
        ).first()
        if permission:
            permissions.append(permission)
    return permissions


@transaction.atomic
def ensure_role_groups() -> None:
    admin_group, _ = Group.objects.get_or_create(name=ROLE_ADMIN)
    admin_group.permissions.set(Permission.objects.all())

    for role_code, permission_labels in ROLE_PERMISSIONS.items():
        group, _ = Group.objects.get_or_create(name=role_code)
        group.permissions.set(_resolve_permissions(permission_labels))
