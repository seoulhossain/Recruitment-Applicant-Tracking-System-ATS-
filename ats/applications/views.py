import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods

from common.pagination import paginate_queryset, parse_pagination
from common.users import get_request_user_or_system
from jobs.models import Job
from notifications.tasks import send_bulk_rejections

from .models import Application
from .services import submit_application, update_application_status


def _parse_json(request):
	if request.content_type == 'application/json':
		if not request.body:
			return {}, None
		try:
			return json.loads(request.body), None
		except json.JSONDecodeError:
			return None, 'Invalid JSON payload'
	return request.POST.dict(), None


def _serialize_application(application: Application) -> dict[str, object]:
	candidate_name = application.candidate.get_full_name() or application.candidate.username
	return {
		'id': application.id,
		'job_id': application.job_id,
		'job_title': application.job.title,
		'candidate_id': application.candidate_id,
		'candidate_name': candidate_name,
		'candidate_email': application.candidate.email,
		'status': application.status,
		'submission_date': application.submission_date.isoformat(),
		'updated_at': application.updated_at.isoformat(),
	}


@require_http_methods(['GET'])
def application_list(request):
	applications = Application.objects.select_related('job', 'candidate')
	try:
		page, page_size = parse_pagination(request)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	status = request.GET.get('status')
	job_id = request.GET.get('job_id')
	candidate_id = request.GET.get('candidate_id')
	if status:
		if status not in Application.Status.values:
			return JsonResponse({'error': 'Invalid status filter'}, status=400)
		applications = applications.filter(status=status)
	if job_id:
		applications = applications.filter(job_id=job_id)
	if candidate_id:
		applications = applications.filter(candidate_id=candidate_id)

	page_qs, total = paginate_queryset(applications, page, page_size)
	payload = [_serialize_application(item) for item in page_qs]
	return JsonResponse({
		'count': total,
		'page': page,
		'page_size': page_size,
		'results': payload,
	})


@require_http_methods(['GET'])
def application_detail(request, application_id: int):
	application = get_object_or_404(Application, id=application_id)
	return JsonResponse(_serialize_application(application))


@require_http_methods(['POST'])
def apply_for_job(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	job_id = data.get('job_id') or request.POST.get('job_id')
	if not job_id:
		return JsonResponse({'error': 'job_id is required'}, status=400)
	job = get_object_or_404(Job, id=job_id)

	resume_file = request.FILES.get('resume')
	application = submit_application(get_request_user_or_system(request), job, resume_file)

	return JsonResponse({'id': application.id, 'status': application.status}, status=201)


@require_http_methods(['POST'])
def update_status(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	application_id = data.get('application_id')
	new_status = data.get('status')
	if not application_id:
		return JsonResponse({'error': 'application_id is required'}, status=400)
	if not new_status:
		return JsonResponse({'error': 'status is required'}, status=400)
	if new_status not in Application.Status.values:
		return JsonResponse({'error': 'Invalid status'}, status=400)
	application = get_object_or_404(Application, id=application_id)
	try:
		application = update_application_status(application, new_status, get_request_user_or_system(request))
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': application.id, 'status': application.status})


@require_http_methods(['POST'])
def withdraw(request, application_id: int):
	application = get_object_or_404(Application, id=application_id)
	try:
		application = update_application_status(
			application,
			Application.Status.WITHDRAWN,
			get_request_user_or_system(request),
		)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': application.id, 'status': application.status})


@require_http_methods(['POST'])
def bulk_reject(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	application_ids = data.get('application_ids', [])
	if not isinstance(application_ids, list):
		return JsonResponse({'error': 'application_ids must be a list'}, status=400)
	if not application_ids:
		return JsonResponse({'error': 'application_ids cannot be empty'}, status=400)

	try:
		application_ids = [int(item) for item in application_ids]
	except (TypeError, ValueError):
		return JsonResponse({'error': 'application_ids must contain integers'}, status=400)

	applications = Application.objects.filter(id__in=application_ids)
	updated_ids: list[int] = []
	actor = get_request_user_or_system(request)
	for application in applications:
		try:
			update_application_status(
				application,
				Application.Status.REJECTED,
				actor,
			)
			updated_ids.append(application.id)
		except ValueError:
			continue

	task_result = send_bulk_rejections.delay(updated_ids)
	return JsonResponse({'updated': updated_ids, 'task_id': task_result.id})
