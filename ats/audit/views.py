from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from common.pagination import paginate_queryset, parse_pagination

from .models import AuditLog


@require_http_methods(['GET'])
def list_logs(request):
	logs = AuditLog.objects.all()
	try:
		page, page_size = parse_pagination(request, default_page_size=50, max_page_size=200)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	page_qs, total = paginate_queryset(logs, page, page_size)
	payload = [
		{
			'id': item.id,
			'user_id': item.user_id,
			'action': item.action,
			'timestamp': item.timestamp.isoformat(),
		}
		for item in page_qs
	]
	return JsonResponse({
		'count': total,
		'page': page,
		'page_size': page_size,
		'results': payload,
	})
