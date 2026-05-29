from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from audit.utils import log_action
from jobs.models import Job
from notifications.email_service import send_application_submitted_email, send_application_status_changed_email

from .keywords import extract_keywords
from .models import Application, Resume
from .status import can_transition


def _build_resume(candidate, resume_file) -> Resume | None:
    if not resume_file:
        return None

    extracted: list[str] = []
    try:
        content = resume_file.read()
        if isinstance(content, bytes):
            content = content.decode('utf-8', errors='ignore')
        extracted = extract_keywords(str(content))
    except Exception:
        extracted = []
    finally:
        try:
            resume_file.seek(0)
        except Exception:
            pass

    return Resume.objects.create(
        candidate=candidate,
        file=resume_file,
        extracted_keywords=extracted,
    )


@transaction.atomic
def submit_application(candidate, job: Job, resume_file) -> Application:
    resume = _build_resume(candidate, resume_file)
    application, created = Application.objects.get_or_create(
        candidate=candidate,
        job=job,
        defaults={
            'resume': resume,
            'status': Application.Status.SUBMITTED,
        },
    )
    if created:
        log_action(candidate, 'application_submitted', {'application_id': application.id})
        # Send email to candidate
        send_application_submitted_email(application)
    return application


@transaction.atomic
def update_application_status(
    application: Application,
    new_status: str,
    actor,
    metadata: dict[str, Any] | None = None,
) -> Application:
    if not can_transition(application.status, new_status):
        raise ValueError('Invalid status transition')

    previous_status = application.status
    application.status = new_status
    if new_status == Application.Status.WITHDRAWN:
        application.withdrawn_at = timezone.now()
    application.save(update_fields=['status', 'withdrawn_at', 'updated_at'])

    log_action(actor, 'application_status_updated', {
        'application_id': application.id,
        'from': previous_status,
        'to': new_status,
        **(metadata or {}),
    })
    
    # Send email to candidate about status change
    send_application_status_changed_email(application, previous_status, new_status)

    return application
