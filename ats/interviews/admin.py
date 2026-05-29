from django.contrib import admin

from .models import Feedback, Interview


@admin.register(Interview)
class InterviewAdmin(admin.ModelAdmin):
	list_display = ('id', 'application', 'interviewer', 'scheduled_at', 'status')
	list_filter = ('status',)
	search_fields = ('application__job__title', 'interviewer__username')


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
	list_display = ('id', 'interview', 'rating', 'created_by', 'created_at')
