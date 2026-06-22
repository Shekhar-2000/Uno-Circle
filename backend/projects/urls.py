from django.urls import path
from . import views

urlpatterns = [
    # ── Admin: Projects ──────────────────────────────────────────────────────
    path('', views.list_projects, name='project-list'),
    path('<uuid:pk>/', views.project_detail, name='project-detail'),
    path('<uuid:pk>/documents/', views.list_documents, name='project-documents'),
    path('<uuid:pk>/documents/upload/', views.upload_document, name='project-document-upload'),
    path('<uuid:pk>/milestones/', views.create_milestone, name='project-milestone-create'),
    path('phases/<int:pk>/', views.update_phase, name='project-phase-update'),
    path('milestones/<int:pk>/', views.update_milestone, name='project-milestone-update'),

    # ── Tasks ────────────────────────────────────────────────────────────────
    path('<uuid:pk>/tasks/', views.list_project_tasks, name='project-tasks'),
    path('phases/<int:phase_pk>/tasks/', views.create_task, name='task-create'),
    path('tasks/<int:pk>/', views.task_detail, name='task-detail'),

    # ── Daily Updates ─────────────────────────────────────────────────────────
    path('<uuid:pk>/updates/', views.daily_updates, name='project-daily-updates'),
    path('updates/<int:update_pk>/photos/', views.upload_site_photo, name='site-photo-upload'),

    # ── PM Features: Health, Gantt, Checklist, Costs ──────────────────────────
    path('<uuid:pk>/health/', views.project_health, name='project-health'),
    path('<uuid:pk>/costs/', views.project_costs, name='project-costs'),
    path('<uuid:pk>/checklist/', views.project_checklist, name='project-checklist'),
    path('checklist/<int:pk>/', views.checklist_item_detail, name='checklist-item-detail'),
    path('checklist/<int:pk>/photo/', views.checklist_item_photo, name='checklist-item-photo'),

    # ── Client Portal ────────────────────────────────────────────────────────
    path('portal/dashboard/', views.portal_dashboard, name='portal-dashboard'),
    path('portal/documents/', views.portal_documents, name='portal-documents'),
    path('portal/payments/', views.portal_payments, name='portal-payments'),
    path('portal/timeline/', views.portal_timeline, name='portal-timeline'),

    # ── Public: Invitation & Signup ──────────────────────────────────────────
    path('portal/invitation/<uuid:token>/', views.invitation_detail, name='portal-invitation-detail'),
    path('portal/signup/', views.portal_signup, name='portal-signup'),

    # ── Phase 2 Roadmap Plans ────────────────────────────────────────────────
    path('phase2-plans/', views.phase2_plans_list_create, name='phase2-plans-list-create'),
    path('phase2-plans/<uuid:pk>/', views.phase2_plan_detail, name='phase2-plan-detail'),
]
