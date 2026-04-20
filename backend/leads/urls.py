from django.urls import path
from . import views

urlpatterns = [
    # Public
    path('', views.create_lead, name='lead-create'),
    path('webhook/', views.webhook_lead, name='lead-webhook'),

    # Admin (authenticated)
    path('list/', views.list_leads, name='lead-list'),
    path('stats/', views.dashboard_stats, name='lead-stats'),
    path('analytics/', views.analytics_data, name='lead-analytics'),
    path('team/', views.list_team_members, name='team-list'),

    # Follow-ups
    path('followups/upcoming/', views.upcoming_followups, name='followup-upcoming'),
    path('followups/<int:pk>/complete/', views.complete_followup, name='followup-complete'),

    # Lead-specific
    path('<uuid:pk>/', views.lead_detail, name='lead-detail'),
    path('<uuid:pk>/send-value-drop/', views.send_value_drop, name='lead-value-drop'),
    path('<uuid:pk>/followups/', views.lead_followups, name='lead-followups'),
]
