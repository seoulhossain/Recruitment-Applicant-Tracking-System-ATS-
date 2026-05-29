from __future__ import annotations

from typing import Any

from django.contrib.auth import get_user_model

from .models import AuditLog

User = get_user_model()


def log_action(user: User | None, action: str, metadata: dict[str, Any] | None = None) -> None:
    AuditLog.objects.create(user=user, action=action, metadata=metadata or {})
