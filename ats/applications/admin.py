from django.contrib import admin

from .models import Application, Resume


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
	list_display = ('id', 'candidate', 'created_at')
	search_fields = ('candidate__username', 'candidate__email')


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
	list_display = ('id', 'candidate', 'job', 'status', 'submission_date')
	list_filter = ('status',)
	search_fields = ('candidate__username', 'job__title')
