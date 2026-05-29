from .models import Application

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    Application.Status.SUBMITTED: {
        Application.Status.SHORTLISTED,
        Application.Status.INTERVIEWING,
        Application.Status.REJECTED,
        Application.Status.WITHDRAWN,
    },
    Application.Status.SHORTLISTED: {
        Application.Status.INTERVIEWING,
        Application.Status.REJECTED,
        Application.Status.WITHDRAWN,
    },
    Application.Status.INTERVIEWING: {
        Application.Status.REVIEWED,
        Application.Status.REJECTED,
        Application.Status.WITHDRAWN,
    },
    Application.Status.REVIEWED: {
        Application.Status.HIRED,
        Application.Status.REJECTED,
    },
    Application.Status.REJECTED: set(),
    Application.Status.WITHDRAWN: set(),
    Application.Status.HIRED: set(),
}


def can_transition(current: str, target: str) -> bool:
    return target in ALLOWED_TRANSITIONS.get(current, set())
