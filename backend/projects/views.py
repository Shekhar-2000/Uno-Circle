import logging
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Sum, Max
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework_simplejwt.tokens import RefreshToken

from leads.rbac import get_team_role, is_manager, deny
from .models import Project, ProjectPhase, Document, PaymentMilestone, PortalInvitation, Task, DailyUpdate, DailyPhoto, InspectionItem
from .serializers import (
    ProjectSerializer,
    ProjectClientSerializer,
    ProjectPhaseSerializer,
    DocumentSerializer,
    PaymentMilestoneSerializer,
    TaskSerializer,
    DailyUpdateSerializer,
    DailyPhotoSerializer,
    InspectionItemSerializer,
)

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════════════════════════
# ADMIN VIEWS
# ═══════════════════════════════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_projects(request):
    """
    GET /api/projects/
    Lists all active projects for admin dashboard.
    RBAC: DESIGN_CONSULTANT sees only their assigned projects.
    """
    role = get_team_role(request)
    projects = Project.objects.select_related('lead', 'client_user', 'lead__assigned_to', 'lead__assigned_to__user').all()

    # RBAC: DESIGN_CONSULTANT sees only projects where they are the lead assignee
    if role == 'DESIGN_CONSULTANT':
        try:
            projects = projects.filter(lead__assigned_to=request.user.team_profile)
        except Exception:
            projects = projects.none()

    status_filter = request.query_params.get('status')
    phase_filter = request.query_params.get('current_phase')
    search = request.query_params.get('search')

    if status_filter:
        projects = projects.filter(status=status_filter)
    if phase_filter:
        projects = projects.filter(current_phase=phase_filter)
    if search:
        from django.db.models import Q
        projects = projects.filter(
            Q(project_name__icontains=search) | Q(lead__name__icontains=search)
        )

    serializer = ProjectSerializer(projects, many=True, context={'request': request})
    return Response({'count': projects.count(), 'projects': serializer.data})


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def project_detail(request, pk):
    """
    GET  /api/projects/<uuid>/
    PATCH /api/projects/<uuid>/
    RBAC: PATCH restricted to MANAGER only.
    """
    project = get_object_or_404(
        Project.objects.select_related('lead', 'client_user', 'lead__assigned_to', 'lead__assigned_to__user'),
        pk=pk
    )

    if request.method == 'GET':
        serializer = ProjectSerializer(project, context={'request': request})
        return Response(serializer.data)

    # PATCH: only MANAGER can update project fields
    if not is_manager(request):
        return deny('Only Managers can update project details.')

    # Update allowed fields
    allowed = ['project_name', 'project_type', 'address', 'total_value',
               'current_phase', 'status', 'start_date', 'expected_completion']
    update_data = {k: v for k, v in request.data.items() if k in allowed}

    for key, value in update_data.items():
        setattr(project, key, value)
    project.save()
    project.refresh_from_db()

    serializer = ProjectSerializer(project, context={'request': request})
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def upload_document(request, pk):
    """
    POST /api/projects/<uuid>/documents/
    Upload a document to a project.
    RBAC: DESIGN_CONSULTANT can only upload to their assigned projects; MANAGER can upload to any.
    """
    role = get_team_role(request)
    project = get_object_or_404(Project, pk=pk)

    # RBAC: Check if user has access to this project
    if role == 'DESIGN_CONSULTANT':
        try:
            if project.lead.assigned_to != request.user.team_profile:
                return deny('You can only upload documents to your assigned projects.')
        except Exception:
            return deny('You do not have access to this project.')

    serializer = DocumentSerializer(data=request.data, context={'request': request})

    if serializer.is_valid():
        serializer.save(project=project, uploaded_by=request.user)
        logger.info(f"[Document] Uploaded '{serializer.data['title']}' to project {project.id}")
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_documents(request, pk):
    """
    GET /api/projects/<uuid>/documents/
    List all documents for a project.
    """
    project = get_object_or_404(Project, pk=pk)
    docs = project.documents.all()
    serializer = DocumentSerializer(docs, many=True, context={'request': request})
    return Response({'documents': serializer.data})


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_phase(request, pk):
    """
    PATCH /api/projects/phases/<id>/
    Update a project phase status.
    """
    phase = get_object_or_404(ProjectPhase, pk=pk)

    allowed = ['status', 'start_date', 'end_date', 'notes']
    for key in allowed:
        if key in request.data:
            setattr(phase, key, request.data[key])
    phase.save()

    # Auto-update project's current_phase to latest IN_PROGRESS phase
    project = phase.project
    in_progress = project.phases.filter(status='IN_PROGRESS').order_by('order').last()
    if in_progress:
        project.current_phase = in_progress.phase_name.upper()
        project.save(update_fields=['current_phase'])

    return Response(ProjectPhaseSerializer(phase).data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_milestone(request, pk):
    """
    PATCH /api/projects/milestones/<id>/
    Update a payment milestone (mark as paid, etc).
    """
    milestone = get_object_or_404(PaymentMilestone, pk=pk)

    allowed = ['status', 'paid_date', 'payment_reference', 'title', 'amount', 'due_date']
    for key in allowed:
        if key in request.data:
            setattr(milestone, key, request.data[key])
    milestone.save()

    return Response(PaymentMilestoneSerializer(milestone).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_milestone(request, pk):
    """
    POST /api/projects/<uuid>/milestones/
    Add a payment milestone to a project.
    """
    project = get_object_or_404(Project, pk=pk)
    serializer = PaymentMilestoneSerializer(data=request.data)

    if serializer.is_valid():
        # Auto-set order to next position
        max_order = project.milestones.aggregate(max_order=models.Max('order'))['max_order'] or 0
        serializer.save(project=project, order=max_order + 1)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ═══════════════════════════════════════════════════════════════════════════════
# TASKS
# ═══════════════════════════════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_project_tasks(request, pk):
    """
    GET /api/projects/<uuid>/tasks/
    All tasks for a project, optionally filtered by status.
    """
    project = get_object_or_404(Project, pk=pk)
    tasks = Task.objects.filter(milestone__project=project).select_related(
        'milestone', 'assigned_to', 'created_by'
    )
    status_filter = request.query_params.get('status')
    if status_filter:
        tasks = tasks.filter(status=status_filter)

    serializer = TaskSerializer(tasks, many=True)
    return Response({'tasks': serializer.data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_task(request, phase_pk):
    """
    POST /api/projects/phases/<id>/tasks/
    Create a task inside a milestone.
    """
    phase = get_object_or_404(ProjectPhase, pk=phase_pk)
    serializer = TaskSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(milestone=phase, created_by=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def task_detail(request, pk):
    """
    PATCH /api/projects/tasks/<id>/  — update status, assignee, due_date etc.
    DELETE /api/projects/tasks/<id>/ — remove task (MANAGER only).
    """
    task = get_object_or_404(Task, pk=pk)

    if request.method == 'DELETE':
        if not is_manager(request):
            return deny('Only Managers can delete tasks.')
        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    allowed = ['title', 'description', 'status', 'due_date', 'assigned_to']
    for key in allowed:
        if key in request.data:
            setattr(task, key, request.data[key])
    task.save()
    return Response(TaskSerializer(task).data)


# ═══════════════════════════════════════════════════════════════════════════════
# DAILY UPDATES
# ═══════════════════════════════════════════════════════════════════════════════

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def daily_updates(request, pk):
    """
    GET  /api/projects/<uuid>/updates/ — list all daily updates for a project.
    POST /api/projects/<uuid>/updates/ — create a new daily update.
    """
    project = get_object_or_404(Project, pk=pk)

    if request.method == 'GET':
        updates = project.daily_updates.prefetch_related('photos').select_related('engineer')
        serializer = DailyUpdateSerializer(updates, many=True, context={'request': request})
        return Response({'updates': serializer.data})

    serializer = DailyUpdateSerializer(data=request.data)
    if serializer.is_valid():
        update = serializer.save(project=project, engineer=request.user)
        return Response(
            DailyUpdateSerializer(update, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def upload_site_photo(request, update_pk):
    """
    POST /api/projects/updates/<id>/photos/
    Attach one or more photos to a daily update.
    """
    update = get_object_or_404(DailyUpdate, pk=update_pk)
    photos = []
    for img in request.FILES.getlist('images'):
        caption = request.data.get('caption', '')
        photo = DailyPhoto.objects.create(update=update, image=img, caption=caption)
        photos.append(photo)

    serializer = DailyPhotoSerializer(photos, many=True, context={'request': request})
    return Response({'photos': serializer.data}, status=status.HTTP_201_CREATED)


# ═══════════════════════════════════════════════════════════════════════════════
# PROJECT MANAGEMENT FEATURES: Health, Gantt, Inspection, Costs
# ═══════════════════════════════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def project_health(request, pk):
    """
    GET /api/projects/<uuid>/health/
    Returns RAG status across 3 dimensions: timeline, tasks, budget.
    """
    from django.utils import timezone
    project = get_object_or_404(
        Project.objects.prefetch_related('phases__tasks', 'milestones'),
        pk=pk
    )
    today = timezone.now().date()

    # Timeline health: delayed phases + time progress vs completion progress
    delayed_phases = sum(1 for p in project.phases.all() if p.is_delayed)
    phases_list = list(project.phases.all())
    overall_completion = 0
    if phases_list:
        overall_completion = round(sum(p.completion_percentage for p in phases_list) / len(phases_list))

    time_elapsed_pct = 0
    if project.start_date and project.expected_completion:
        total_days = (project.expected_completion - project.start_date).days
        if total_days > 0:
            elapsed = (today - project.start_date).days
            time_elapsed_pct = round(min(elapsed / total_days * 100, 100), 1)

    timeline_gap = overall_completion - time_elapsed_pct
    if delayed_phases == 0 and timeline_gap >= -5:
        timeline_status = 'GREEN'
        timeline_label = 'On Track'
    elif delayed_phases == 1 or timeline_gap < -5:
        timeline_status = 'YELLOW'
        timeline_label = 'Slightly Delayed'
    else:
        timeline_status = 'RED'
        timeline_label = 'Significantly Delayed'
    timeline_detail = f"{overall_completion}% done, {time_elapsed_pct}% of time elapsed"

    # Task health: blocked + overdue tasks
    all_tasks = Task.objects.filter(milestone__project=project)
    blocked_tasks = all_tasks.filter(status='BLOCKED').count()
    overdue_tasks = sum(1 for t in all_tasks if t.is_overdue)
    problem_tasks = blocked_tasks + overdue_tasks

    if problem_tasks == 0:
        tasks_status = 'GREEN'
        tasks_label = 'All Clear'
    elif problem_tasks <= 2:
        tasks_status = 'YELLOW'
        tasks_label = 'Needs Attention'
    else:
        tasks_status = 'RED'
        tasks_label = 'Blocked'
    tasks_detail = f"{blocked_tasks} blocked, {overdue_tasks} overdue"

    # Budget health: overdue payment milestones
    overdue_milestones = project.milestones.filter(status='OVERDUE').count()
    overdue_amount = project.milestones.filter(status='OVERDUE').aggregate(s=Sum('amount'))['s'] or 0

    if overdue_milestones == 0:
        budget_status = 'GREEN'
        budget_label = 'Payments Current'
    elif overdue_milestones == 1:
        budget_status = 'YELLOW'
        budget_label = 'Overdue Payment'
    else:
        budget_status = 'RED'
        budget_label = 'Multiple Overdue'

    lakh = float(overdue_amount) / 100000
    budget_detail = f"₹{lakh:.1f}L overdue" if overdue_amount else "No overdue payments"

    # Overall RAG
    statuses = [timeline_status, tasks_status, budget_status]
    if 'RED' in statuses:
        overall = 'RED'
    elif 'YELLOW' in statuses:
        overall = 'YELLOW'
    else:
        overall = 'GREEN'

    score_map = {'GREEN': 100, 'YELLOW': 60, 'RED': 20}
    score = round(sum(score_map[s] for s in statuses) / 3)

    return Response({
        'overall': overall,
        'score': score,
        'dimensions': {
            'timeline': {'status': timeline_status, 'label': timeline_label, 'detail': timeline_detail},
            'tasks': {'status': tasks_status, 'label': tasks_label, 'detail': tasks_detail},
            'budget': {'status': budget_status, 'label': budget_label, 'detail': budget_detail},
        },
        'overall_completion': overall_completion,
        'delayed_phases': delayed_phases,
        'overdue_tasks': overdue_tasks,
        'blocked_tasks': blocked_tasks,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def project_costs(request, pk):
    """
    GET /api/projects/<uuid>/costs/
    Returns full payment breakdown for costs tracking.
    """
    project = get_object_or_404(Project, pk=pk)
    milestones = project.milestones.all()

    contract_value = float(project.total_value or 0)
    total_paid = float(milestones.filter(status='PAID').aggregate(s=Sum('amount'))['s'] or 0)
    total_overdue = float(milestones.filter(status='OVERDUE').aggregate(s=Sum('amount'))['s'] or 0)
    total_pending = float(milestones.filter(status='PENDING').aggregate(s=Sum('amount'))['s'] or 0)
    pct_paid = round(total_paid / contract_value * 100, 1) if contract_value else 0

    next_milestone = milestones.filter(status='PENDING').order_by('order').first()

    return Response({
        'contract_value': contract_value,
        'total_paid': total_paid,
        'total_pending': total_pending,
        'total_overdue': total_overdue,
        'payment_count': {
            'paid': milestones.filter(status='PAID').count(),
            'pending': milestones.filter(status='PENDING').count(),
            'overdue': milestones.filter(status='OVERDUE').count(),
        },
        'percentage_paid': pct_paid,
        'next_milestone': PaymentMilestoneSerializer(next_milestone).data if next_milestone else None,
        'milestones': PaymentMilestoneSerializer(milestones, many=True).data,
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def project_checklist(request, pk):
    """
    GET  /api/projects/<uuid>/checklist/  - List inspection items
    POST /api/projects/<uuid>/checklist/  - Create item (MANAGER/DESIGN_CONSULTANT only)
    """
    project = get_object_or_404(Project, pk=pk)

    if request.method == 'GET':
        items = project.inspection_items.select_related('phase', 'checked_by')

        phase_filter = request.query_params.get('phase')
        category_filter = request.query_params.get('category')
        status_filter = request.query_params.get('status')

        if phase_filter:
            items = items.filter(phase_id=phase_filter)
        if category_filter:
            items = items.filter(category=category_filter)
        if status_filter:
            items = items.filter(status=status_filter)

        total = items.count()
        passed = items.filter(status__in=['PASS', 'FAIL']).count()
        pass_count = items.filter(status='PASS').count()

        serializer = InspectionItemSerializer(items, many=True, context={'request': request})
        return Response({
            'items': serializer.data,
            'summary': {
                'total': total,
                'checked': passed,
                'pass_count': pass_count,
                'pass_rate': round(pass_count / total * 100, 1) if total else 0,
            },
        })

    # POST — MANAGER/DESIGN_CONSULTANT only
    role = get_team_role(request)
    if role not in ('MANAGER', 'DESIGN_CONSULTANT'):
        return deny('Only Managers and Design Consultants can add checklist items.')

    serializer = InspectionItemSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        max_order = project.inspection_items.aggregate(m=Max('order'))['m'] or 0
        serializer.save(project=project, order=max_order + 1)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def checklist_item_detail(request, pk):
    """
    PATCH /api/projects/checklist/<int>/
    Update status, notes, and other fields. Auto-stamps checked_by/checked_at.
    """
    from django.utils import timezone
    item = get_object_or_404(InspectionItem, pk=pk)
    allowed = ['status', 'notes', 'phase', 'title', 'category', 'order']
    for key in allowed:
        if key in request.data:
            setattr(item, key, request.data[key])

    # Auto-stamp checked_by/checked_at on first transition away from PENDING
    if 'status' in request.data and request.data['status'] != 'PENDING':
        if not item.checked_at:
            item.checked_at = timezone.now()
            item.checked_by = request.user

    item.save()
    return Response(InspectionItemSerializer(item, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def checklist_item_photo(request, pk):
    """
    POST /api/projects/checklist/<int>/photo/
    Upload photo evidence to an inspection item.
    """
    item = get_object_or_404(InspectionItem, pk=pk)
    photo = request.FILES.get('photo')
    if not photo:
        return Response({'error': 'No photo file provided.'}, status=status.HTTP_400_BAD_REQUEST)

    item.photo = photo
    item.save(update_fields=['photo'])
    return Response(InspectionItemSerializer(item, context={'request': request}).data)


# ═══════════════════════════════════════════════════════════════════════════════
# CLIENT PORTAL VIEWS
# ═══════════════════════════════════════════════════════════════════════════════

def _get_client_project(user):
    """Get the project for the authenticated client user."""
    return get_object_or_404(
        Project.objects.select_related('lead', 'lead__assigned_to', 'lead__assigned_to__user'),
        client_user=user,
        status__in=['ACTIVE', 'ON_HOLD'],
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def portal_dashboard(request):
    """
    GET /api/portal/dashboard/
    Returns the client's project overview.
    """
    project = _get_client_project(request.user)
    serializer = ProjectClientSerializer(project, context={'request': request})

    # Add payment summary
    milestones = project.milestones.all()
    total_value = float(project.total_value) if project.total_value else 0
    total_paid = float(milestones.filter(status='PAID').aggregate(s=Sum('amount'))['s'] or 0)
    next_milestone = milestones.filter(status='PENDING').first()

    data = serializer.data
    data['payment_summary'] = {
        'total_value': total_value,
        'total_paid': total_paid,
        'total_pending': total_value - total_paid,
        'percentage_paid': round((total_paid / total_value * 100) if total_value else 0, 1),
        'next_milestone': PaymentMilestoneSerializer(next_milestone).data if next_milestone else None,
    }

    # Days into project
    if project.start_date:
        from django.utils import timezone
        days = (timezone.now().date() - project.start_date).days
        data['days_into_project'] = max(days, 0)
    else:
        data['days_into_project'] = 0

    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def portal_documents(request):
    """
    GET /api/portal/documents/
    Returns documents visible to the client.
    """
    project = _get_client_project(request.user)
    docs = project.documents.filter(is_visible_to_client=True)
    serializer = DocumentSerializer(docs, many=True, context={'request': request})
    return Response({'documents': serializer.data})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def portal_payments(request):
    """
    GET /api/portal/payments/
    Returns the client's payment ledger.
    """
    project = _get_client_project(request.user)
    milestones = project.milestones.all()
    serializer = PaymentMilestoneSerializer(milestones, many=True)

    total_value = float(project.total_value) if project.total_value else 0
    total_paid = float(milestones.filter(status='PAID').aggregate(s=Sum('amount'))['s'] or 0)

    return Response({
        'milestones': serializer.data,
        'summary': {
            'total_value': total_value,
            'total_paid': total_paid,
            'total_pending': total_value - total_paid,
            'percentage_paid': round((total_paid / total_value * 100) if total_value else 0, 1),
        },
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def portal_timeline(request):
    """
    GET /api/portal/timeline/
    Returns the project phase timeline for the client.
    """
    project = _get_client_project(request.user)
    phases = project.phases.all()
    serializer = ProjectPhaseSerializer(phases, many=True)

    return Response({
        'project_name': project.project_name,
        'current_phase': project.current_phase,
        'current_phase_display': project.get_current_phase_display(),
        'phases': serializer.data,
    })


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC SIGNUP VIEWS
# ═══════════════════════════════════════════════════════════════════════════════

@api_view(['GET'])
@permission_classes([AllowAny])
def invitation_detail(request, token):
    """
    GET /api/projects/portal/invitation/<token>/
    Publicly verify a token and get client/project info.
    """
    invite = get_object_or_404(PortalInvitation.objects.select_related('project', 'project__lead'), token=token)

    if invite.is_used:
        return Response({'error': 'This invitation has already been used.'}, status=status.HTTP_410_GONE)

    if invite.is_expired():
        return Response({'error': 'This invitation has expired.'}, status=status.HTTP_410_GONE)

    return Response({
        'client_name': invite.project.lead.name,
        'project_name': invite.project.project_name,
        'email': invite.project.lead.email,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def portal_signup(request):
    """
    POST /api/projects/portal/signup/
    Set password, create User, link to Project.
    """
    token_str = request.data.get('token')
    password = request.data.get('password')

    if not token_str or not password:
        return Response({'error': 'Token and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    invite = get_object_or_404(PortalInvitation.objects.select_related('project', 'project__lead'), token=token_str)

    if invite.is_used or invite.is_expired():
        return Response({'error': 'Invitation invalid or expired.'}, status=status.HTTP_410_GONE)

    try:
        with transaction.atomic():
            lead = invite.project.lead
            # Username = Email as per requirements
            username = lead.email

            # Check if user already exists
            if User.objects.filter(username=username).exists():
                user = User.objects.get(username=username)
                # If they already have a password and authenticated, maybe error out?
                # But for now, we just update their link to the project.
            else:
                user = User.objects.create_user(
                    username=username,
                    email=username,
                    password=password,
                    first_name=lead.name.split()[0] if lead.name else '',
                    last_name=' '.join(lead.name.split()[1:]) if lead.name and len(lead.name.split()) > 1 else '',
                )

            # Link to Project
            project = invite.project
            project.client_user = user
            project.save()

            # Mark invite as used
            invite.is_used = True
            invite.save()

            # Auto-login via JWT tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                'success': True,
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': {
                    'username': user.username,
                    'name': user.get_full_name() or user.username,
                    'is_staff': user.is_staff
                }
            })
    except Exception as e:
        logger.error(f"[PortalSignup] Failed for token {token_str}: {e}")
        return Response({'error': 'Internal error during signup.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ─── Phase 2 Roadmap Plans ────────────────────────────────────────────────────

from .models import Phase2Plan
from .serializers import Phase2PlanSerializer


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def phase2_plans_list_create(request):
    """
    GET  /api/projects/phase2-plans/        List all roadmap plans (ordered).
    POST /api/projects/phase2-plans/        Create a new plan.
    """
    if request.method == 'GET':
        plans = Phase2Plan.objects.all()
        serializer = Phase2PlanSerializer(plans, many=True)
        return Response({'plans': serializer.data, 'count': plans.count()})

    serializer = Phase2PlanSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def phase2_plan_detail(request, pk):
    """
    GET    /api/projects/phase2-plans/<uuid>/   Single plan.
    PATCH  /api/projects/phase2-plans/<uuid>/   Update fields.
    DELETE /api/projects/phase2-plans/<uuid>/   Remove plan (and its children).
    """
    plan = get_object_or_404(Phase2Plan, pk=pk)

    if request.method == 'GET':
        return Response(Phase2PlanSerializer(plan).data)

    if request.method == 'PATCH':
        serializer = Phase2PlanSerializer(plan, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    plan.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
