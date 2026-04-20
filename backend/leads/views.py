import logging
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Lead, TeamMember, FollowUp
from .serializers import (
    LeadSerializer,
    LeadCreateSerializer,
    LeadUpdateSerializer,
    LeadWebhookSerializer,
    TeamMemberSerializer,
    FollowUpSerializer,
    FollowUpCreateSerializer,
)
from .services.value_drop import trigger_value_drop

logger = logging.getLogger(__name__)


# ─── Public: Lead Form Submission ─────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def create_lead(request):
    """
    POST /api/leads/
    Accepts lead from the Uno Suite website form.
    Auto-triggers Value Drop on success.
    """
    serializer = LeadCreateSerializer(data=request.data)
    if serializer.is_valid():
        lead = serializer.save()
        logger.info(f"[Lead] New lead created: {lead.name} ({lead.lead_source})")

        # Fire Value Drop (email + WhatsApp)
        try:
            trigger_value_drop(lead)
        except Exception as e:
            logger.error(f"[Lead] Value Drop failed for {lead.id}: {e}")

        return Response(
            {
                'success': True,
                'message': (
                    f"Thank you, {lead.name}! We've received your enquiry "
                    "and sent you our exclusive 2026 Interior Designs guide."
                ),
                'lead_id': str(lead.id),
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {'success': False, 'errors': serializer.errors},
        status=status.HTTP_400_BAD_REQUEST,
    )


# ─── Webhook: Meta Ads / External Sources ─────────────────────────────────────

@api_view(['POST', 'GET'])
@permission_classes([AllowAny])
def webhook_lead(request):
    """
    POST /api/leads/webhook/
    Receives leads from Meta Ads Lead Gen Forms, WhatsApp, or other platforms.

    GET /api/leads/webhook/
    Meta webhook verification (returns hub.challenge).
    """
    # Meta webhook verification handshake
    if request.method == 'GET':
        challenge = request.query_params.get('hub.challenge')
        if challenge:
            return Response(int(challenge), status=status.HTTP_200_OK)
        return Response({'status': 'webhook active'})

    # Parse Meta Ads payload format
    data = request.data
    if 'entry' in data:
        data = _parse_meta_ads_payload(data)
        if not data:
            return Response({'success': False, 'error': 'Could not parse Meta Ads payload.'}, status=400)

    serializer = LeadWebhookSerializer(data=data)
    if serializer.is_valid():
        lead = serializer.save()
        logger.info(f"[Webhook] Lead received via webhook: {lead.name}")

        try:
            trigger_value_drop(lead)
        except Exception as e:
            logger.error(f"[Webhook] Value Drop failed for {lead.id}: {e}")

        return Response(
            {'success': True, 'lead_id': str(lead.id)},
            status=status.HTTP_201_CREATED,
        )

    logger.warning(f"[Webhook] Invalid payload: {serializer.errors}")
    return Response(
        {'success': False, 'errors': serializer.errors},
        status=status.HTTP_400_BAD_REQUEST,
    )


def _parse_meta_ads_payload(payload: dict) -> dict | None:
    """Normalizes Meta Lead Ads webhook payload into our Lead format."""
    try:
        entry = payload['entry'][0]
        changes = entry['changes'][0]['value']
        field_data = changes.get('field_data', [])

        result = {
            'lead_source': 'FACEBOOK_ADS',
            'project_type': 'RESIDENTIAL',  # Default
        }
        for field in field_data:
            name = field.get('name', '').lower()
            values = field.get('values', [''])
            value = values[0] if values else ''

            if 'name' in name or 'full_name' in name:
                result['name'] = value
            elif 'email' in name:
                result['email'] = value
            elif 'phone' in name or 'mobile' in name:
                result['phone'] = value
            elif 'budget' in name:
                result['budget'] = value
            elif 'project' in name or 'type' in name:
                result['project_type'] = value.upper() if value else 'RESIDENTIAL'

        return result if result.get('name') else None
    except (KeyError, IndexError, TypeError) as e:
        logger.error(f"[Webhook] Meta payload parse error: {e}")
        return None


# ─── Admin: Lead List ──────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_leads(request):
    """
    GET /api/leads/list/
    Returns all leads with optional filters.
    Query params: status, lead_source, project_type, assigned_to, search
    """
    queryset = Lead.objects.select_related('assigned_to', 'assigned_to__user').all()

    # Filters
    status_filter = request.query_params.get('status')
    source_filter = request.query_params.get('lead_source')
    type_filter = request.query_params.get('project_type')
    assignee_filter = request.query_params.get('assigned_to')
    search = request.query_params.get('search')

    if status_filter:
        queryset = queryset.filter(status=status_filter)
    if source_filter:
        queryset = queryset.filter(lead_source=source_filter)
    if type_filter:
        queryset = queryset.filter(project_type=type_filter)
    if assignee_filter:
        if assignee_filter == 'unassigned':
            queryset = queryset.filter(assigned_to__isnull=True)
        else:
            queryset = queryset.filter(assigned_to_id=assignee_filter)
    if search:
        from django.db.models import Q
        queryset = queryset.filter(
            Q(name__icontains=search) | Q(email__icontains=search) | Q(phone__icontains=search)
        )

    serializer = LeadSerializer(queryset, many=True)
    return Response({'count': queryset.count(), 'leads': serializer.data})


# ─── Admin: Lead Detail & Update ──────────────────────────────────────────────

@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def lead_detail(request, pk):
    """
    GET  /api/leads/<uuid>/
    PATCH /api/leads/<uuid>/
    """
    lead = get_object_or_404(Lead.objects.select_related('assigned_to', 'assigned_to__user'), pk=pk)

    if request.method == 'GET':
        return Response(LeadSerializer(lead).data)

    serializer = LeadUpdateSerializer(lead, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        lead.refresh_from_db()
        return Response(LeadSerializer(lead).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─── Admin: Manual Value Drop Trigger ─────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_value_drop(request, pk):
    """
    POST /api/leads/<uuid>/send-value-drop/
    Manually re-trigger the Value Drop for a specific lead.
    """
    lead = get_object_or_404(Lead, pk=pk)
    sent = trigger_value_drop(lead)

    if sent:
        return Response({'success': True, 'message': 'Value Drop sent successfully.'})
    return Response(
        {'success': False, 'message': 'Could not send Value Drop. Check email/WhatsApp configuration or lead contact details.'},
        status=status.HTTP_400_BAD_REQUEST,
    )


# ─── Admin: Dashboard Stats ────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """
    GET /api/leads/stats/
    Returns summary statistics for the admin dashboard.
    """
    from datetime import timedelta

    now = timezone.now()
    today = now.date()
    total = Lead.objects.count()
    new_today = Lead.objects.filter(created_at__date=today).count()
    drops_sent = Lead.objects.filter(value_drop_sent=True).count()
    by_status = {s: Lead.objects.filter(status=s).count() for s, _ in Lead.Status.choices}
    by_source = {s: Lead.objects.filter(lead_source=s).count() for s, _ in Lead.LeadSource.choices}

    # Follow-up stats
    overdue_followups = FollowUp.objects.filter(
        completed=False,
        scheduled_date__lt=now,
    ).count()
    upcoming_today = FollowUp.objects.filter(
        completed=False,
        scheduled_date__date=today,
    ).count()

    return Response({
        'total_leads': total,
        'new_today': new_today,
        'value_drops_sent': drops_sent,
        'by_status': by_status,
        'by_source': by_source,
        'overdue_followups': overdue_followups,
        'upcoming_today': upcoming_today,
    })


# ─── Admin: Analytics Data ────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_data(_request):
    """
    GET /api/leads/analytics/
    Returns all chart data for the analytics dashboard in a single call.
    """
    from datetime import timedelta
    from django.db.models import Count
    from django.db.models.functions import TruncMonth

    # Pipeline by status
    by_status = [
        {'status': label, 'count': Lead.objects.filter(status=code).count()}
        for code, label in Lead.Status.choices
    ]

    # By source
    by_source = [
        {'source': label, 'count': Lead.objects.filter(lead_source=code).count()}
        for code, label in Lead.LeadSource.choices
        if Lead.objects.filter(lead_source=code).exists()
    ]

    # By budget
    by_budget = [
        {'budget': label, 'count': Lead.objects.filter(budget=code).count()}
        for code, label in Lead.Budget.choices
        if Lead.objects.filter(budget=code).exists()
    ]

    # By property category
    by_property = [
        {'category': label, 'count': Lead.objects.filter(property_category=code).count()}
        for code, label in Lead.PropertyCategory.choices
        if Lead.objects.filter(property_category=code).exists()
    ]

    # Monthly volume — last 6 months
    six_months_ago = timezone.now() - timedelta(days=180)
    monthly = (
        Lead.objects
        .filter(created_at__gte=six_months_ago)
        .annotate(month=TruncMonth('created_at'))
        .values('month')
        .annotate(count=Count('id'))
        .order_by('month')
    )
    monthly_trend = [
        {'month': entry['month'].strftime('%b %Y'), 'leads': entry['count']}
        for entry in monthly
    ]

    # Summary stats
    total = Lead.objects.count()
    won = Lead.objects.filter(status='WON').count()
    lost = Lead.objects.filter(status='LOST').count()
    closed = won + lost
    win_rate = round((won / closed) * 100, 1) if closed > 0 else 0

    # Project financials
    from projects.models import Project, PaymentMilestone
    from django.db.models import Sum as DSum
    total_project_value = Project.objects.aggregate(t=DSum('total_value'))['t'] or 0
    total_paid = PaymentMilestone.objects.filter(status='PAID').aggregate(t=DSum('amount'))['t'] or 0
    total_pending = PaymentMilestone.objects.filter(status__in=['PENDING', 'OVERDUE']).aggregate(t=DSum('amount'))['t'] or 0

    return Response({
        'summary': {
            'total_leads': total,
            'won': won,
            'lost': lost,
            'win_rate': win_rate,
            'active_projects': Project.objects.filter(status='ACTIVE').count(),
            'total_project_value': float(total_project_value),
            'total_paid': float(total_paid),
            'total_pending': float(total_pending),
        },
        'by_status': by_status,
        'by_source': by_source,
        'by_budget': by_budget,
        'by_property': by_property,
        'monthly_trend': monthly_trend,
    })


# ─── Admin: Team Members ──────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_team_members(request):
    """
    GET /api/leads/team/
    Returns all active team members.
    """
    members = TeamMember.objects.filter(is_active=True).select_related('user')
    serializer = TeamMemberSerializer(members, many=True)
    return Response({'team': serializer.data})


# ─── Admin: Follow-Ups ────────────────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def lead_followups(request, pk):
    """
    GET  /api/leads/<uuid>/followups/  — list follow-ups for a lead
    POST /api/leads/<uuid>/followups/  — create a follow-up
    """
    lead = get_object_or_404(Lead, pk=pk)

    if request.method == 'GET':
        followups = FollowUp.objects.filter(lead=lead).select_related('created_by')
        serializer = FollowUpSerializer(followups, many=True)
        return Response({'followups': serializer.data})

    serializer = FollowUpCreateSerializer(data=request.data)
    if serializer.is_valid():
        followup = serializer.save(lead=lead, created_by=request.user)
        return Response(
            FollowUpSerializer(followup).data,
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def complete_followup(request, pk):
    """
    PATCH /api/leads/followups/<id>/complete/
    Marks a follow-up as completed.
    """
    followup = get_object_or_404(FollowUp, pk=pk)
    followup.completed = True
    followup.completed_at = timezone.now()
    followup.save(update_fields=['completed', 'completed_at'])
    return Response(FollowUpSerializer(followup).data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def upcoming_followups(request):
    """
    GET /api/leads/followups/upcoming/
    Returns follow-ups scheduled in the next 7 days.
    """
    from datetime import timedelta

    now = timezone.now()
    week_from_now = now + timedelta(days=7)

    followups = FollowUp.objects.filter(
        completed=False,
        scheduled_date__gte=now,
        scheduled_date__lte=week_from_now,
    ).select_related('lead', 'created_by')

    serializer = FollowUpSerializer(followups, many=True)
    return Response({'followups': serializer.data})
