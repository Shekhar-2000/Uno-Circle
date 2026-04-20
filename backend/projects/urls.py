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

    # ── Client Portal ────────────────────────────────────────────────────────
    path('portal/dashboard/', views.portal_dashboard, name='portal-dashboard'),
    path('portal/documents/', views.portal_documents, name='portal-documents'),
    path('portal/payments/', views.portal_payments, name='portal-payments'),
    path('portal/timeline/', views.portal_timeline, name='portal-timeline'),

    # ── Public: Invitation & Signup ──────────────────────────────────────────
    path('portal/invitation/<uuid:token>/', views.invitation_detail, name='portal-invitation-detail'),
    path('portal/signup/', views.portal_signup, name='portal-signup'),
]
