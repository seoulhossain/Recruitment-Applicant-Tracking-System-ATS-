from __future__ import annotations

from datetime import timedelta

from django.db import transaction

from audit.utils import log_action
from applications.models import Application
from applications.services import update_application_status
from notifications.email_service import send_interview_scheduled_email, send_interview_scheduled_to_recruiter

from .models import Interview


def _has_overlap(start, end, interviews) -> bool:
    for interview in interviews:
        other_start = interview.scheduled_at
        other_end = other_start + timedelta(minutes=interview.duration_minutes)
        if start < other_end and end > other_start:
            return True
    return False


def ensure_slot_available(application: Application, interviewer, scheduler, scheduled_at, duration_minutes: int) -> None:
    start = scheduled_at
    end = scheduled_at + timedelta(minutes=duration_minutes)

    candidate_interviews = Interview.objects.filter(
        application__candidate=application.candidate,
        scheduled_at__date=scheduled_at.date(),
        status=Interview.Status.SCHEDULED,
    )
    if _has_overlap(start, end, candidate_interviews):
        raise ValueError('Candidate is not available for that slot')

    interviewer_interviews = Interview.objects.filter(
        interviewer=interviewer,
        scheduled_at__date=scheduled_at.date(),
        status=Interview.Status.SCHEDULED,
    )
    if _has_overlap(start, end, interviewer_interviews):
        raise ValueError('Interviewer is not available for that slot')

    scheduler_interviews = Interview.objects.filter(
        scheduler=scheduler,
        scheduled_at__date=scheduled_at.date(),
        status=Interview.Status.SCHEDULED,
    )
    if _has_overlap(start, end, scheduler_interviews):
        raise ValueError('Scheduler is not available for that slot')


@transaction.atomic
def schedule_interview(
    application: Application,
    interviewer,
    scheduler,
    scheduled_at,
    duration_minutes: int = 60,
) -> Interview:
    ensure_slot_available(application, interviewer, scheduler, scheduled_at, duration_minutes)

    interview = Interview.objects.create(
        application=application,
        interviewer=interviewer,
        scheduler=scheduler,
        scheduled_at=scheduled_at,
        duration_minutes=duration_minutes,
    )

    if application.status != Application.Status.INTERVIEWING:
        update_application_status(application, Application.Status.INTERVIEWING, scheduler)
    log_action(scheduler, 'interview_scheduled', {'interview_id': interview.id})
    
    # Send emails
    send_interview_scheduled_email(interview)
    send_interview_scheduled_to_recruiter(interview)

    return interview


@transaction.atomic
def reschedule_interview(
    interview: Interview,
    scheduler,
    scheduled_at,
    duration_minutes: int = 60,
) -> Interview:
    if interview.status != Interview.Status.SCHEDULED:
        raise ValueError('Only scheduled interviews can be rescheduled')

    ensure_slot_available(
        interview.application,
        interview.interviewer,
        scheduler,
        scheduled_at,
        duration_minutes,
    )

    interview.scheduled_at = scheduled_at
    interview.duration_minutes = duration_minutes
    interview.save(update_fields=['scheduled_at', 'duration_minutes', 'updated_at'])
    log_action(scheduler, 'interview_rescheduled', {'interview_id': interview.id})
    return interview


@transaction.atomic
def cancel_interview(interview: Interview, actor) -> Interview:
    if interview.status != Interview.Status.SCHEDULED:
        raise ValueError('Only scheduled interviews can be canceled')
    interview.status = Interview.Status.CANCELED
    interview.save(update_fields=['status', 'updated_at'])
    log_action(actor, 'interview_canceled', {'interview_id': interview.id})
    return interview


@transaction.atomic
def complete_interview(interview: Interview, actor) -> Interview:
    if interview.status != Interview.Status.SCHEDULED:
        raise ValueError('Only scheduled interviews can be completed')
    interview.status = Interview.Status.COMPLETED
    interview.save(update_fields=['status', 'updated_at'])
    log_action(actor, 'interview_completed', {'interview_id': interview.id})
    return interview
