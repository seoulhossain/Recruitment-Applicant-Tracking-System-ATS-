import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_datetime
from django.views.decorators.http import require_http_methods

from accounts.models import User
from applications.models import Application
from common.pagination import paginate_queryset, parse_pagination
from common.users import get_request_user_or_system

from .models import Feedback, Interview
from .services import cancel_interview, complete_interview, reschedule_interview, schedule_interview


def _parse_json(request):
	if request.content_type == 'application/json':
		if not request.body:
			return {}, None
		try:
			return json.loads(request.body), None
		except json.JSONDecodeError:
			return None, 'Invalid JSON payload'
	return request.POST.dict(), None


@require_http_methods(['POST'])
def schedule(request):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	application_id = data.get('application_id')
	interviewer_id = data.get('interviewer_id')
	scheduled_at = parse_datetime(data.get('scheduled_at', ''))
	duration_minutes = int(data.get('duration_minutes', 60))

	if not application_id:
		return JsonResponse({'error': 'application_id is required'}, status=400)
	if not interviewer_id:
		return JsonResponse({'error': 'interviewer_id is required'}, status=400)
	if duration_minutes <= 0:
		return JsonResponse({'error': 'duration_minutes must be > 0'}, status=400)

	if not scheduled_at:
		return JsonResponse({'error': 'Invalid scheduled_at'}, status=400)

	application = get_object_or_404(Application, id=application_id)
	interviewer = get_object_or_404(User, id=interviewer_id)

	try:
		scheduler = get_request_user_or_system(request)
		interview = schedule_interview(
			application=application,
			interviewer=interviewer,
			scheduler=scheduler,
			scheduled_at=scheduled_at,
			duration_minutes=duration_minutes,
		)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': interview.id, 'status': interview.status}, status=201)


@require_http_methods(['GET'])
def interview_list(request):
	interviews = Interview.objects.select_related('application', 'interviewer', 'scheduler')
	try:
		page, page_size = parse_pagination(request)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	status = request.GET.get('status')
	if status and status not in Interview.Status.values:
		return JsonResponse({'error': 'Invalid status filter'}, status=400)

	application_id = request.GET.get('application_id')
	interviewer_id = request.GET.get('interviewer_id')
	if application_id:
		interviews = interviews.filter(application_id=application_id)
	if interviewer_id:
		interviews = interviews.filter(interviewer_id=interviewer_id)
	if status:
		interviews = interviews.filter(status=status)

	page_qs, total = paginate_queryset(interviews, page, page_size)
	payload = [
		{
			'id': item.id,
			'application_id': item.application_id,
			'interviewer_id': item.interviewer_id,
			'scheduler_id': item.scheduler_id,
			'scheduled_at': item.scheduled_at.isoformat(),
			'duration_minutes': item.duration_minutes,
			'status': item.status,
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
def reschedule(request, interview_id: int):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	scheduled_at = parse_datetime(data.get('scheduled_at', ''))
	duration_minutes = int(data.get('duration_minutes', 60))
	if not scheduled_at:
		return JsonResponse({'error': 'Invalid scheduled_at'}, status=400)
	if duration_minutes <= 0:
		return JsonResponse({'error': 'duration_minutes must be > 0'}, status=400)

	interview = get_object_or_404(Interview, id=interview_id)
	try:
		interview = reschedule_interview(
			interview=interview,
			scheduler=get_request_user_or_system(request),
			scheduled_at=scheduled_at,
			duration_minutes=duration_minutes,
		)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': interview.id, 'status': interview.status})


@require_http_methods(['POST'])
def cancel(request, interview_id: int):
	interview = get_object_or_404(Interview, id=interview_id)
	try:
		interview = cancel_interview(interview, get_request_user_or_system(request))
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': interview.id, 'status': interview.status})


@require_http_methods(['POST'])
def complete(request, interview_id: int):
	interview = get_object_or_404(Interview, id=interview_id)
	try:
		interview = complete_interview(interview, get_request_user_or_system(request))
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)
	return JsonResponse({'id': interview.id, 'status': interview.status})


@require_http_methods(['POST'])
def add_feedback(request, interview_id: int):
	data, error = _parse_json(request)
	if error:
		return JsonResponse({'error': error}, status=400)
	comments = (data.get('comments') or '').strip()
	rating = int(data.get('rating', 0))

	if not comments:
		return JsonResponse({'error': 'comments is required'}, status=400)
	if rating < 1 or rating > 5:
		return JsonResponse({'error': 'rating must be between 1 and 5'}, status=400)

	interview = get_object_or_404(Interview, id=interview_id)
	feedback = Feedback.objects.create(
		interview=interview,
		comments=comments,
		rating=rating,
		created_by=get_request_user_or_system(request),
	)
	return JsonResponse({'id': feedback.id}, status=201)


@require_http_methods(['GET'])
def feedback_list(request, interview_id: int):
	feedback_entries = Feedback.objects.filter(interview_id=interview_id)
	try:
		page, page_size = parse_pagination(request)
	except ValueError as exc:
		return JsonResponse({'error': str(exc)}, status=400)

	page_qs, total = paginate_queryset(feedback_entries, page, page_size)
	payload = [
		{
			'id': item.id,
			'interview_id': item.interview_id,
			'comments': item.comments,
			'rating': item.rating,
			'created_by': item.created_by_id,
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
