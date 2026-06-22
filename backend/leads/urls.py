from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'remarks', views.RemarkViewSet, basename='remark')
router.register(r'inventory', views.InventoryUnitViewSet, basename='inventory')
router.register(r'bookings', views.BookingDetailsViewSet, basename='booking')
router.register(r'audit-logs', views.AuditLogViewSet, basename='auditlog')
router.register(r'notifications', views.NotificationViewSet, basename='notification')
router.register(r'chat', views.ChatMessageViewSet, basename='chat')

urlpatterns = [
    # Public
    path('', views.create_lead, name='lead-create'),
    path('webhook/', views.webhook_lead, name='lead-webhook'),
    path('import/', views.import_leads_csv, name='lead-import-csv'),

    # Admin (authenticated)
    path('list/', views.list_leads, name='lead-list'),
    path('stats/', views.dashboard_stats, name='lead-stats'),
    path('dashboard/', views.combined_dashboard, name='dashboard-combined'),
    path('analytics/', views.analytics_data, name='lead-analytics'),
    path('analytics/export/', views.export_analytics_csv, name='analytics-export-csv'),
    path('activity/', views.activity_feed, name='activity-feed'),
    path('team/', views.list_team_members, name='team-list'),
    path('team-performance/', views.team_performance, name='team-performance'),

    # Follow-ups
    path('followups/upcoming/', views.upcoming_followups, name='followup-upcoming'),
    path('followups/<int:pk>/complete/', views.complete_followup, name='followup-complete'),

    # Tasks
    path('tasks/create/', views.create_task_simple, name='task-create-simple'),

    # Bulk actions + CSV export
    path('bulk-assign/', views.bulk_assign_leads, name='lead-bulk-assign'),
    path('bulk-status/', views.bulk_update_status, name='lead-bulk-status'),
    path('bulk-delete/', views.bulk_delete_leads, name='lead-bulk-delete'),
    path('export-csv/', views.export_leads_csv, name='lead-export-csv'),
    path('notifications/mark-all-read/', views.mark_all_notifications_read, name='notification-mark-all-read'),

    # Lead-specific
    path('<uuid:pk>/', views.lead_detail, name='lead-detail'),
    path('<uuid:pk>/send-value-drop/', views.send_value_drop, name='lead-value-drop'),
    path('<uuid:pk>/send-whatsapp-followup/', views.send_whatsapp_followup, name='lead-whatsapp-followup'),
    path('<uuid:pk>/followups/', views.lead_followups, name='lead-followups'),
    path('api/', include(router.urls)),
]
