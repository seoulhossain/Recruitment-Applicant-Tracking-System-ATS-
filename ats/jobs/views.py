import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods

from audit.utils import log_action
from common.pagination import paginate_queryset, parse_pagination
from common.users import get_request_user_or_system

from .models import Job
from .tasks import scrape_internal_job_boards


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
def job_list(request):
	status = request.GET.get('status')
	query = request.GET.get('q')
	try:
		page, page_size = parse_pagination(request)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	jobs = Job.objects.all()
	if status:
		if status not in Job.Status.values:
			return JsonResponse({'error': 'Invalid status filter'}, status=400)
		jobs = jobs.filter(status=status)
	if query:
		jobs = jobs.filter(title__icontains=query)

	page_qs, total = paginate_queryset(jobs, page, page_size)

	payload = [
		{
			'id': job.id,
			'title': job.title,
			'status': job.status,
			'created_by': job.created_by_id,
		}
		for job in page_qs
	]
	return JsonResponse({
		'count': total,
		'page': page,
		'page_size': page_size,
		'results': payload,
	})


@require_http_methods(['GET'])
def job_detail(request, job_id: int):
	job = get_object_or_404(Job, id=job_id)
	return JsonResponse({
		'id': job.id,
		'title': job.title,
		'description': job.description,
		'requirements': job.requirements,
		'status': job.status,
		'created_by': job.created_by_id,
		'created_at': job.created_at.isoformat(),
		'updated_at': job.updated_at.isoformat(),
	})


@require_http_methods(['POST'])
def job_create(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)

	title = (data.get('title') or '').strip()
	description = (data.get('description') or '').strip()
	requirements = (data.get('requirements') or '').strip()
	status = data.get('status', Job.Status.DRAFT)

	if not title:
		return JsonResponse({'error': 'title is required'}, status=400)
	if not description:
		return JsonResponse({'error': 'description is required'}, status=400)
	if not requirements:
		return JsonResponse({'error': 'requirements is required'}, status=400)
	if status not in Job.Status.values:
		return JsonResponse({'error': 'Invalid status'}, status=400)

	actor = get_request_user_or_system(request)
	job = Job.objects.create(
		title=title,
		description=description,
		requirements=requirements,
		status=status,
		created_by=actor,
	)
	log_action(actor, 'job_created', {'job_id': job.id})
	return JsonResponse({'id': job.id, 'status': job.status}, status=201)


@require_http_methods(['POST'])
def job_update(request, job_id: int):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)

	job = get_object_or_404(Job, id=job_id)
	if 'status' in data and data['status'] not in Job.Status.values:
		return JsonResponse({'error': 'Invalid status'}, status=400)

	updated_fields = False
	for field in ['title', 'description', 'requirements', 'status']:
		if field in data:
			setattr(job, field, data[field])
			updated_fields = True

	if not updated_fields:
		return JsonResponse({'error': 'No fields to update'}, status=400)
	job.save()

	log_action(get_request_user_or_system(request), 'job_updated', {'job_id': job.id})
	return JsonResponse({'id': job.id, 'status': job.status})


@require_http_methods(['POST'])
def job_delete(request, job_id: int):
	job = get_object_or_404(Job, id=job_id)
	job.delete()
	log_action(get_request_user_or_system(request), 'job_deleted', {'job_id': job_id})
	return JsonResponse({'status': 'deleted'})


@require_http_methods(['POST'])
def trigger_scrape(request):
	try:
		task_result = scrape_internal_job_boards.delay()
	except Exception as exc:
		count = scrape_internal_job_boards.run()
		return JsonResponse({
			'task_id': None,
			'status': 'completed_inline',
			'count': count,
			'warning': str(exc),
		}, status=202)
	return JsonResponse({'task_id': task_result.id})
