"""Email service for sending system notifications."""
from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string


def send_application_submitted_email(application):
	"""Send email when a candidate submits an application."""
	candidate = application.candidate
	job = application.job
	
	subject = f"Application Submitted - {job.title}"
	
	context = {
		'candidate_name': candidate.get_full_name() or candidate.username,
		'job_title': job.title,
		'application_id': application.id,
		'application_date': application.submission_date.strftime('%B %d, %Y'),
	}
	
	html_message = f"""
	<html>
	<body style="font-family: Arial, sans-serif; color: #333;">
		<h2>Application Submitted Successfully</h2>
		<p>Dear {context['candidate_name']},</p>
		<p>Thank you for applying to the position of <strong>{context['job_title']}</strong>.</p>
		<p><strong>Application Details:</strong></p>
		<ul>
			<li>Application ID: {context['application_id']}</li>
			<li>Submitted Date: {context['application_date']}</li>
		</ul>
		<p>We will review your application and get back to you soon.</p>
		<p>Best regards,<br>Recruitment Team</p>
	</body>
	</html>
	"""
	
	send_mail(
		subject=subject,
		message=f"Thank you for applying to {job.title}. Application ID: {application.id}",
		from_email=settings.DEFAULT_FROM_EMAIL,
		recipient_list=[candidate.email],
		html_message=html_message,
		fail_silently=True,
	)


def send_application_status_changed_email(application, old_status, new_status):
	"""Send email when application status changes."""
	candidate = application.candidate
	job = application.job
	
	status_messages = {
		'shortlisted': 'Congratulations! You have been shortlisted.',
		'interviewing': 'Great news! You have been selected for an interview.',
		'reviewed': 'Your application is under review by our hiring team.',
		'rejected': 'Thank you for your interest. Unfortunately, you were not selected at this time.',
		'hired': 'Congratulations! We are pleased to offer you the position!',
		'withdrawn': 'Your application has been withdrawn.',
	}
	
	subject = f"Application Status Updated - {job.title}"
	status_message = status_messages.get(new_status, 'Your application status has been updated.')
	
	html_message = f"""
	<html>
	<body style="font-family: Arial, sans-serif; color: #333;">
		<h2>Application Status Update</h2>
		<p>Dear {candidate.get_full_name() or candidate.username},</p>
		<p>{status_message}</p>
		<p><strong>Application Details:</strong></p>
		<ul>
			<li>Position: {job.title}</li>
			<li>Application ID: {application.id}</li>
			<li>Previous Status: {old_status.replace('_', ' ').title()}</li>
			<li>New Status: {new_status.replace('_', ' ').title()}</li>
		</ul>
		<p>If you have any questions, please feel free to reach out to us.</p>
		<p>Best regards,<br>Recruitment Team</p>
	</body>
	</html>
	"""
	
	send_mail(
		subject=subject,
		message=f"Your application status has been updated to: {new_status.replace('_', ' ').title()}",
		from_email=settings.DEFAULT_FROM_EMAIL,
		recipient_list=[candidate.email],
		html_message=html_message,
		fail_silently=True,
	)


def send_interview_scheduled_email(interview):
	"""Send email when an interview is scheduled."""
	candidate = interview.application.candidate
	job = interview.application.job
	interviewer = interview.interviewer
	
	subject = f"Interview Scheduled - {job.title}"
	
	html_message = f"""
	<html>
	<body style="font-family: Arial, sans-serif; color: #333;">
		<h2>Interview Scheduled</h2>
		<p>Dear {candidate.get_full_name() or candidate.username},</p>
		<p>Your interview for the position of <strong>{job.title}</strong> has been scheduled.</p>
		<p><strong>Interview Details:</strong></p>
		<ul>
			<li>Date & Time: {interview.scheduled_at.strftime('%B %d, %Y at %I:%M %p')}</li>
			<li>Duration: {interview.duration_minutes} minutes</li>
			<li>Interviewer: {interviewer.get_full_name() or interviewer.username}</li>
			<li>Interview ID: {interview.id}</li>
		</ul>
		<p>Please make sure to join on time. If you need to reschedule, please let us know as soon as possible.</p>
		<p>Best regards,<br>Recruitment Team</p>
	</body>
	</html>
	"""
	
	send_mail(
		subject=subject,
		message=f"Your interview for {job.title} is scheduled for {interview.scheduled_at}",
		from_email=settings.DEFAULT_FROM_EMAIL,
		recipient_list=[candidate.email],
		html_message=html_message,
		fail_silently=True,
	)


def send_interview_scheduled_to_recruiter(interview):
	"""Send email to recruiter/hiring manager when interview is scheduled."""
	recruiter = interview.scheduler
	candidate = interview.application.candidate
	job = interview.application.job
	interviewer = interview.interviewer
	
	subject = f"Interview Scheduled - {candidate.get_full_name() or candidate.username} for {job.title}"
	
	html_message = f"""
	<html>
	<body style="font-family: Arial, sans-serif; color: #333;">
		<h2>Interview Scheduled</h2>
		<p>Dear {recruiter.get_full_name() or recruiter.username},</p>
		<p>An interview has been scheduled for the following candidate:</p>
		<p><strong>Candidate Details:</strong></p>
		<ul>
			<li>Name: {candidate.get_full_name() or candidate.username}</li>
			<li>Email: {candidate.email}</li>
			<li>Position: {job.title}</li>
		</ul>
		<p><strong>Interview Details:</strong></p>
		<ul>
			<li>Date & Time: {interview.scheduled_at.strftime('%B %d, %Y at %I:%M %p')}</li>
			<li>Duration: {interview.duration_minutes} minutes</li>
			<li>Interviewer: {interviewer.get_full_name() or interviewer.username}</li>
			<li>Interview ID: {interview.id}</li>
		</ul>
		<p>Best regards,<br>Recruitment System</p>
	</body>
	</html>
	"""
	
	send_mail(
		subject=subject,
		message=f"Interview scheduled for {candidate.get_full_name()} on {interview.scheduled_at}",
		from_email=settings.DEFAULT_FROM_EMAIL,
		recipient_list=[recruiter.email],
		html_message=html_message,
		fail_silently=True,
	)
