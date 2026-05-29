from __future__ import annotations

from django.conf import settings
from django.http import HttpResponse
from django.utils.cache import patch_vary_headers


class DevCorsMiddleware:
    """Allow the local Vite app to call the Django API during development."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get('Origin')
        is_preflight = (
            request.method == 'OPTIONS'
            and origin
            and request.headers.get('Access-Control-Request-Method')
        )

        if is_preflight and self._is_allowed_origin(origin):
            response = HttpResponse(status=204)
        else:
            response = self.get_response(request)

        if origin and self._is_allowed_origin(origin):
            response['Access-Control-Allow-Origin'] = origin
            response['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
            response['Access-Control-Allow-Headers'] = request.headers.get(
                'Access-Control-Request-Headers',
                'Content-Type, X-CSRFToken',
            )
            if settings.DEV_CORS_ALLOW_CREDENTIALS:
                response['Access-Control-Allow-Credentials'] = 'true'
            patch_vary_headers(response, ('Origin',))

        return response

    @staticmethod
    def _is_allowed_origin(origin: str) -> bool:
        return origin in getattr(settings, 'DEV_CORS_ALLOWED_ORIGINS', [])


class ApiCsrfExemptMiddleware:
    """Disable CSRF checks for the no-auth JSON API mode."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if getattr(settings, 'API_DISABLE_CSRF', False) and request.path.startswith('/api/'):
            request._dont_enforce_csrf_checks = True
        return self.get_response(request)
