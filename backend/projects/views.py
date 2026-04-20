import logging
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Sum
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Project, ProjectPhase, Document, PaymentMilestone, PortalInvitation
from .serializers import (
    ProjectSerializer,
    ProjectClientSerializer,
    ProjectPhaseSerializer,
    DocumentSerializer,
    PaymentMilestoneSerializer,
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
    """
    projects = Project.objects.select_related('lead', 'client_user', 'lead__assigned_to', 'lead__assigned_to__user').all()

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
    """
    project = get_object_or_404(
        Project.objects.select_related('lead', 'client_user', 'lead__assigned_to', 'lead__assigned_to__user'),
        pk=pk
    )

    if request.method == 'GET':
        serializer = ProjectSerializer(project, context={'request': request})
        return Response(serializer.data)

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
    """
    project = get_object_or_404(Project, pk=pk)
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
