from django.contrib.auth import get_user_model
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
import json

from common.pagination import paginate_queryset, parse_pagination
from common.users import get_request_user_or_system
from .models import Role


@require_http_methods(['GET'])
def role_list(request):
    """Get all available roles."""
    get_request_user_or_system(request)
    roles = Role.objects.all().order_by('name')
    payload = [
        {
            'id': role.id,
            'name': role.name,
            'code': role.code,
            'description': role.description,
        }
        for role in roles
    ]
    return JsonResponse({
        'results': payload,
    })


@require_http_methods(['GET'])
def user_list(request):
    get_request_user_or_system(request)
    User = get_user_model()
    users = User.objects.select_related('role').all().order_by('username')
    try:
        page, page_size = parse_pagination(request, default_page_size=100)
    except ValueError as exc:
        return JsonResponse({'error': str(exc)}, status=400)

    page_qs, total = paginate_queryset(users, page, page_size)
    payload = []
    for user in page_qs:
        payload.append({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'name': user.get_full_name() or user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'is_staff': user.is_staff,
            'is_active': user.is_active,
            'role': user.role.code if user.role else None,
            'role_id': user.role.id if user.role else None,
        })

    return JsonResponse({
        'count': total,
        'page': page,
        'page_size': page_size,
        'results': payload,
    })


@require_http_methods(['GET'])
def profile(request):
    """Get current user profile."""
    user = get_request_user_or_system(request)
    return JsonResponse({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'name': user.get_full_name() or user.username,
        'is_staff': user.is_staff,
    })


@require_http_methods(['POST'])
def update_profile(request):
    """Update current user profile (password, name, username)."""
    user = get_request_user_or_system(request)
    
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)
    
    # Update first name if provided
    if 'first_name' in data:
        user.first_name = data['first_name'].strip()
    
    # Update last name if provided
    if 'last_name' in data:
        user.last_name = data['last_name'].strip()
    
    # Update email if provided
    if 'email' in data:
        new_email = data['email'].strip()
        if new_email and new_email != user.email:
            # Check if email already exists
            User = get_user_model()
            if User.objects.filter(email=new_email).exclude(id=user.id).exists():
                return JsonResponse({'error': 'Email already in use'}, status=400)
            user.email = new_email
    
    # Update password if provided
    if 'current_password' in data and 'new_password' in data:
        current_password = data['current_password']
        new_password = data['new_password']
        
        # Verify current password
        if not user.check_password(current_password):
            return JsonResponse({'error': 'Current password is incorrect'}, status=400)
        
        # Validate new password
        if not new_password or len(new_password) < 6:
            return JsonResponse({'error': 'New password must be at least 6 characters'}, status=400)
        
        user.set_password(new_password)
    
    try:
        user.save()
    except Exception as exc:
        return JsonResponse({'error': str(exc)}, status=400)
    
    return JsonResponse({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'name': user.get_full_name() or user.username,
        'message': 'Profile updated successfully',
    })


@require_http_methods(['POST'])
def user_update_role(request, user_id: int):
    """Update user role (admin only)."""
    actor = get_request_user_or_system(request)
    
    # Check if actor has permission (must be admin or staff)
    if not actor.is_staff:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    User = get_user_model()
    user = User.objects.get(id=user_id)
    
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)
    
    role_id = data.get('role_id')
    if not role_id:
        return JsonResponse({'error': 'role_id is required'}, status=400)
    
    try:
        role = Role.objects.get(id=role_id)
    except Role.DoesNotExist:
        return JsonResponse({'error': 'Role not found'}, status=404)
    
    user.role = role
    user.save()
    
    return JsonResponse({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'name': user.get_full_name() or user.username,
        'role': user.role.code if user.role else None,
        'role_id': user.role.id if user.role else None,
        'message': f'User role updated to {role.name}',
    })


@require_http_methods(['POST'])
def user_toggle_active(request, user_id: int):
    """Toggle user active status (block/unblock) - admin only."""
    actor = get_request_user_or_system(request)
    
    # Check if actor has permission (must be admin or staff)
    if not actor.is_staff:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    User = get_user_model()
    user = User.objects.get(id=user_id)
    
    # Prevent deactivating yourself
    if user.id == actor.id:
        return JsonResponse({'error': 'Cannot deactivate your own account'}, status=400)
    
    user.is_active = not user.is_active
    user.save()
    
    status_text = 'activated' if user.is_active else 'deactivated'
    return JsonResponse({
        'id': user.id,
        'username': user.username,
        'is_active': user.is_active,
        'message': f'User {status_text}',
    })


@require_http_methods(['DELETE', 'POST'])
def user_delete(request, user_id: int):
    """Delete user - admin only."""
    actor = get_request_user_or_system(request)
    
    # Check if actor has permission (must be admin or staff)
    if not actor.is_staff:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    User = get_user_model()
    user = User.objects.get(id=user_id)
    
    # Prevent deleting yourself
    if user.id == actor.id:
        return JsonResponse({'error': 'Cannot delete your own account'}, status=400)
    
    username = user.username
    user.delete()
    
    return JsonResponse({
        'message': f'User {username} deleted',
    })
