import json

from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from common.pagination import paginate_queryset, parse_pagination
from common.users import get_request_user_or_system

from .models import Notification


def _parse_json(request):
	if request.content_type == 'application/json':
		if not request.body:
			return {}, None
		try:
			return json.loads(request.body), None
		except json.JSONDecodeError:
			return None, 'Invalid JSON payload'
	return request.POST.dict(), None


@require_http_methods(['GET'])
def list_notifications(request):
	user = get_request_user_or_system(request)
	notifications = Notification.objects.filter(user=user)
	try:
		page, page_size = parse_pagination(request)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	page_qs, total = paginate_queryset(notifications, page, page_size)
	payload = [
		{
			'id': item.id,
			'message': item.message,
			'status': item.status,
			'created_at': item.created_at.isoformat(),
		}
		for item in page_qs
	]
	return JsonResponse({
		'count': total,
		'page': page,
		'page_size': page_size,
		'results': payload,
	})


@require_http_methods(['POST'])
def mark_read(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	notification_id = data.get('notification_id')
	if not notification_id:
		return JsonResponse({'error': 'notification_id is required'}, status=400)
	user = get_request_user_or_system(request)
	notification = Notification.objects.filter(id=notification_id, user=user).first()
	if not notification:
		return JsonResponse({'error': 'Not found'}, status=404)
	notification.status = Notification.Status.READ
	notification.save(update_fields=['status'])
	return JsonResponse({'id': notification.id, 'status': notification.status})
