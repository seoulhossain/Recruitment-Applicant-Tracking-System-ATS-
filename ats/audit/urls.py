from django.urls import path

from . import views

urlpatterns = [
    path('', views.list_logs, name='audit_list'),
]
