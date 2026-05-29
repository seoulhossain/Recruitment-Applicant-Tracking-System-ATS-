from django.urls import path

from . import views

urlpatterns = [
    path('roles/', views.role_list, name='role_list'),
    path('users/', views.user_list, name='user_list'),
    path('users/<int:user_id>/update-role/', views.user_update_role, name='user_update_role'),
    path('users/<int:user_id>/toggle-active/', views.user_toggle_active, name='user_toggle_active'),
    path('users/<int:user_id>/delete/', views.user_delete, name='user_delete'),
    path('profile/', views.profile, name='profile'),
    path('profile/update/', views.update_profile, name='update_profile'),
]
