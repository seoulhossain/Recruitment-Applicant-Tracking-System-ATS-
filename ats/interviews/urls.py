from django.urls import path

from . import views

urlpatterns = [
    path('', views.interview_list, name='interview_list'),
    path('schedule/', views.schedule, name='interview_schedule'),
    path('<int:interview_id>/reschedule/', views.reschedule, name='interview_reschedule'),
    path('<int:interview_id>/cancel/', views.cancel, name='interview_cancel'),
    path('<int:interview_id>/complete/', views.complete, name='interview_complete'),
    path('<int:interview_id>/feedback/', views.add_feedback, name='feedback_add'),
    path('<int:interview_id>/feedback/list/', views.feedback_list, name='feedback_list'),
]
