from django.urls import path

from . import views

urlpatterns = [
    path('', views.application_list, name='application_list'),
    path('<int:application_id>/', views.application_detail, name='application_detail'),
    path('apply/', views.apply_for_job, name='apply_for_job'),
    path('status/', views.update_status, name='application_update_status'),
    path('<int:application_id>/withdraw/', views.withdraw, name='application_withdraw'),
    path('bulk-reject/', views.bulk_reject, name='application_bulk_reject'),
]
