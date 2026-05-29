from __future__ import annotations

import re

from django.contrib.auth import get_user_model


def get_request_user_or_system(request):
    user = getattr(request, 'user', None)
    if getattr(user, 'is_authenticated', False):
        return user

    User = get_user_model()
    requested_username = request.headers.get('X-ATS-User', '').strip()
    if requested_username:
        username = re.sub(r'[^a-zA-Z0-9_@.+-]', '_', requested_username)[:150]
        system_user, _ = User.objects.get_or_create(
            username=username,
            defaults={
                'email': f'{username[:120]}@example.com',
                'first_name': username,
                'is_staff': request.headers.get('X-ATS-Role') == 'admin',
            },
        )
        return system_user

    existing_user = User.objects.order_by('id').first()
    if existing_user:
        return existing_user

    system_user, _ = User.objects.get_or_create(
        username='api_user',
        defaults={
            'email': 'api_user@example.com',
            'first_name': 'API',
            'last_name': 'User',
            'is_staff': True,
        },
    )
    return system_user
