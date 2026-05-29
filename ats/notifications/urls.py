from django.urls import path

from . import views

urlpatterns = [
    path('', views.list_notifications, name='notification_list'),
    path('read/', views.mark_read, name='notification_mark_read'),
]
