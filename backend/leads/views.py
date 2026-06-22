import logging
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import (
    Lead, TeamMember, FollowUp, Remark, InventoryUnit, 
    BookingDetails, AuditLog, Notification, ChatMessage
)
from .serializers import (
    LeadSerializer,
    LeadCreateSerializer,
    LeadUpdateSerializer,
    LeadWebhookSerializer,
    TeamMemberSerializer,
    FollowUpSerializer,
    FollowUpCreateSerializer,
    RemarkSerializer,
    InventoryUnitSerializer,
    BookingDetailsSerializer,
    AuditLogSerializer,
    NotificationSerializer,
    ChatMessageSerializer,
)
from .services.value_drop import trigger_value_drop
from .rbac import get_team_role, is_manager, deny
from .notifications import notify, notify_managers

logger = logging.getLogger(__name__)


# ─── Public: Lead Form Submission ─────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def create_lead(request):
    """
    POST /api/leads/
    Accepts lead from the Uno Circle website form.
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


# ─── Bulk CSV Import ──────────────────────────────────────────────────────────

VALID_BUDGETS = {c[0] for c in Lead.Budget.choices}
VALID_SOURCES = {c[0] for c in Lead.LeadSource.choices}
VALID_PROJECT_TYPES = {c[0] for c in Lead.ProjectType.choices}
VALID_PROPERTIES = {c[0] for c in Lead.PropertyCategory.choices}
VALID_STATUSES = {c[0] for c in Lead.Status.choices}


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def import_leads_csv(request):
    """
    POST /api/leads/import/
    Multipart upload: file=<csv>
    Required headers: name, phone, budget, project_type
    Optional headers: email, lead_source, property_category, status, notes
    Returns: { created, errors: [{row, message, data}] }
    """
    import csv
    import io

    upload = request.FILES.get('file')
    if not upload:
        return Response(
            {'success': False, 'error': 'No file uploaded. Send multipart with field "file".'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        text = upload.read().decode('utf-8-sig')
    except UnicodeDecodeError:
        return Response(
            {'success': False, 'error': 'File must be UTF-8 encoded CSV.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return Response(
            {'success': False, 'error': 'CSV is empty or has no header row.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    headers = {h.strip().lower(): h for h in reader.fieldnames}
    required = ('name', 'phone', 'budget', 'project_type')
    missing = [r for r in required if r not in headers]
    if missing:
        return Response(
            {'success': False, 'error': f'Missing required columns: {", ".join(missing)}'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    created = 0
    errors = []
    for idx, row in enumerate(reader, start=2):  # row 1 is header
        clean = {k.strip().lower(): (v or '').strip() for k, v in row.items() if k}
        try:
            name = clean.get('name')
            phone = clean.get('phone')
            budget = (clean.get('budget') or '').upper()
            project_type = (clean.get('project_type') or '').upper()
            email = clean.get('email') or None
            source = (clean.get('lead_source') or 'WEBSITE').upper()
            prop_cat = (clean.get('property_category') or '').upper()
            row_status = (clean.get('status') or 'COLD').upper()
            notes = clean.get('notes') or ''

            if not name:
                raise ValueError('name is required')
            if not phone:
                raise ValueError('phone is required')
            if budget not in VALID_BUDGETS:
                raise ValueError(f'budget must be one of {sorted(VALID_BUDGETS)}')
            if project_type not in VALID_PROJECT_TYPES:
                raise ValueError(f'project_type must be one of {sorted(VALID_PROJECT_TYPES)}')
            if source not in VALID_SOURCES:
                raise ValueError(f'lead_source must be one of {sorted(VALID_SOURCES)}')
            if prop_cat and prop_cat not in VALID_PROPERTIES:
                raise ValueError(f'property_category must be one of {sorted(VALID_PROPERTIES)}')
            if row_status not in VALID_STATUSES:
                row_status = 'COLD'

            Lead.objects.create(
                name=name,
                phone=phone,
                email=email,
                budget=budget,
                project_type=project_type,
                lead_source=source,
                property_category=prop_cat or '',
                status=row_status,
                notes=notes,
            )
            created += 1
        except Exception as e:
            errors.append({'row': idx, 'message': str(e), 'data': clean})

    return Response(
        {'success': True, 'created': created, 'errors': errors, 'error_count': len(errors)},
        status=status.HTTP_200_OK,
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

    RBAC: SALES members see only their assigned leads.
    DESIGN_CONSULTANT members see no leads (empty list).
    """
    role = get_team_role(request)
    queryset = Lead.objects.select_related('assigned_to', 'assigned_to__user').all()

    # RBAC: SALES members see only their assigned leads
    if role == 'SALES':
        try:
            queryset = queryset.filter(assigned_to=request.user.team_profile)
        except Exception:
            return Response({'count': 0, 'leads': []})

    # RBAC: DESIGN_CONSULTANT has no leads access
    if role == 'DESIGN_CONSULTANT':
        return Response({'count': 0, 'leads': []})

    # Filters (applied after role-based filtering)
    status_filter = request.query_params.get('status')
    source_filter = request.query_params.get('lead_source')
    type_filter = request.query_params.get('project_type')
    category_filter = request.query_params.get('property_category')
    assignee_filter = request.query_params.get('assigned_to')
    search = request.query_params.get('search')

    if status_filter:
        queryset = queryset.filter(status=status_filter)
    if source_filter:
        queryset = queryset.filter(lead_source=source_filter)
    if type_filter:
        queryset = queryset.filter(project_type=type_filter)
    if category_filter:
        queryset = queryset.filter(property_category=category_filter)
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

    old_assigned = lead.assigned_to_id
    old_status = lead.status

    serializer = LeadUpdateSerializer(lead, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        lead.refresh_from_db()

        # Notify newly assigned team member
        if lead.assigned_to_id and lead.assigned_to_id != old_assigned:
            notify(
                lead.assigned_to.user,
                f"Lead assigned to you: {lead.name}",
                f"{request.user.get_full_name() or request.user.username} assigned {lead.name} to you.",
            )

        # Notify managers when a lead is converted
        if lead.status == 'CONVERTED' and old_status != 'CONVERTED':
            notify_managers(
                f"Lead converted: {lead.name}",
                f"{lead.name} has been marked as CONVERTED by {request.user.get_full_name() or request.user.username}.",
            )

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


# ─── Admin: Manual WhatsApp Follow-up Trigger ─────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_whatsapp_followup(request, pk):
    """
    POST /api/leads/<uuid>/send-whatsapp-followup/
    Manually send a follow-up message via WhatsApp to the lead.
    """
    from .services.whatsapp import send_followup_whatsapp
    lead = get_object_or_404(Lead, pk=pk)
    sent = send_followup_whatsapp(lead)

    if sent:
        lead.last_whatsapp_followup = timezone.now()
        lead.save(update_fields=['last_whatsapp_followup'])
        return Response({
            'success': True, 
            'message': 'WhatsApp follow-up sent successfully.',
            'last_whatsapp_followup': lead.last_whatsapp_followup
        })
    return Response(
        {'success': False, 'message': 'Could not send WhatsApp follow-up. Check configuration or lead contact details.'},
        status=status.HTTP_400_BAD_REQUEST,
    )


# ─── Admin: Dashboard Stats ────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """
    GET /api/leads/stats/
    Returns summary statistics for the admin dashboard.
    RBAC: SALES members see stats for their assigned leads only.
    """
    from datetime import timedelta

    role = get_team_role(request)
    now = timezone.now()
    today = now.date()

    # Base queryset — scoped by role
    if role == 'SALES':
        try:
            base_qs = Lead.objects.filter(assigned_to=request.user.team_profile)
        except Exception:
            base_qs = Lead.objects.none()
    else:
        base_qs = Lead.objects.all()

    total = base_qs.count()
    new_today = base_qs.filter(created_at__date=today).count()
    drops_sent = base_qs.filter(value_drop_sent=True).count()
    by_status = {s: base_qs.filter(status=s).count() for s, _ in Lead.Status.choices}
    by_source = {s: base_qs.filter(lead_source=s).count() for s, _ in Lead.LeadSource.choices}

    # Follow-up stats — scope to this user's follow-ups for SALES
    if role == 'SALES':
        overdue_followups = FollowUp.objects.filter(
            completed=False,
            scheduled_date__lt=now,
            created_by=request.user,
        ).count()
        upcoming_today = FollowUp.objects.filter(
            completed=False,
            scheduled_date__date=today,
            created_by=request.user,
        ).count()
    else:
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
def analytics_data(request):
    """
    GET /api/leads/analytics/?from=2026-01-01&to=2026-05-31
    Returns all chart data for the analytics dashboard in a single call.
    Query params: from (YYYY-MM-DD), to (YYYY-MM-DD) — filter by date range
    RBAC: MANAGER only.
    """
    if not is_manager(request):
        return deny('Analytics is available to Managers only.')
    from datetime import timedelta, datetime
    from django.db.models import Count
    from django.db.models.functions import TruncMonth

    # Parse date range from query params
    from_date_str = request.query_params.get('from')
    to_date_str = request.query_params.get('to')

    try:
        from_date = datetime.strptime(from_date_str, '%Y-%m-%d').date() if from_date_str else None
        to_date = datetime.strptime(to_date_str, '%Y-%m-%d').date() if to_date_str else None
    except ValueError:
        from_date = None
        to_date = None

    # Apply date filtering to base queryset
    base_qs = Lead.objects.all()
    if from_date:
        base_qs = base_qs.filter(created_at__gte=from_date)
    if to_date:
        base_qs = base_qs.filter(created_at__lte=to_date)

    # Pipeline by status
    by_status = [
        {'status': label, 'count': base_qs.filter(status=code).count()}
        for code, label in Lead.Status.choices
    ]

    # By source
    by_source = [
        {'source': label, 'count': base_qs.filter(lead_source=code).count()}
        for code, label in Lead.LeadSource.choices
        if base_qs.filter(lead_source=code).exists()
    ]

    # By budget
    by_budget = [
        {'budget': label, 'count': base_qs.filter(budget=code).count()}
        for code, label in Lead.Budget.choices
        if base_qs.filter(budget=code).exists()
    ]

    # By property category
    by_property = [
        {'category': label, 'count': base_qs.filter(property_category=code).count()}
        for code, label in Lead.PropertyCategory.choices
        if base_qs.filter(property_category=code).exists()
    ]

    # Conversion funnel — leads by status (progressive stages)
    conversion_funnel = [
        {'stage': 'Cold', 'leads': base_qs.filter(status='COLD').count()},
        {'stage': 'Warm', 'leads': base_qs.filter(status='WARM').count()},
        {'stage': 'Intent', 'leads': base_qs.filter(status='INTENT').count()},
        {'stage': 'Site Visit', 'leads': base_qs.filter(status='SITE_VISITED').count()},
        {'stage': 'CP', 'leads': base_qs.filter(status='CP').count()},
        {'stage': 'Converted', 'leads': base_qs.filter(status='CONVERTED').count()},
    ]

    # Monthly volume
    if from_date and to_date:
        monthly_qs = base_qs.filter(created_at__gte=from_date, created_at__lte=to_date)
    elif from_date:
        monthly_qs = base_qs.filter(created_at__gte=from_date)
    elif to_date:
        monthly_qs = base_qs.filter(created_at__lte=to_date)
    else:
        six_months_ago = timezone.now() - timedelta(days=180)
        monthly_qs = base_qs.filter(created_at__gte=six_months_ago)

    monthly = (
        monthly_qs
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
    total = base_qs.count()
    converted = base_qs.filter(status='CONVERTED').count()
    closed = base_qs.filter(status='CLOSED').count()
    all_final = converted + closed
    win_rate = round((converted / all_final * 100) if all_final > 0 else 0, 1)

    # Project financials (not filtered by date range, shows all projects)
    from projects.models import Project, PaymentMilestone
    from django.db.models import Sum as DSum
    total_project_value = Project.objects.aggregate(t=DSum('total_value'))['t'] or 0
    total_paid = PaymentMilestone.objects.filter(status='PAID').aggregate(t=DSum('amount'))['t'] or 0
    total_pending = PaymentMilestone.objects.filter(status__in=['PENDING', 'OVERDUE']).aggregate(t=DSum('amount'))['t'] or 0

    # Revenue pipeline by project phase
    PHASE_ORDER = ['DESIGN', 'PROCUREMENT', 'EXECUTION', 'HANDOVER']
    revenue_by_phase = []
    for phase_key in PHASE_ORDER:
        phase_value = Project.objects.filter(current_phase=phase_key).aggregate(t=DSum('total_value'))['t'] or 0
        revenue_by_phase.append({'phase': phase_key.title(), 'value': float(phase_value)})

    return Response({
        'summary': {
            'total_leads': total,
            'converted': converted,
            'closed': closed,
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
        'conversion_funnel': conversion_funnel,
        'revenue_by_phase': revenue_by_phase,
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


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def team_performance(request):
    """
    GET /api/leads/team-performance/?range=today|week|month
    Returns per-member performance metrics: leads, tasks, follow-ups, site updates.
    RBAC: MANAGER only.
    """
    if not is_manager(request):
        return deny('Team performance data is available to Managers only.')

    from django.db.models import Count, Q
    from django.utils import timezone
    from datetime import timedelta
    from projects.models import Task, DailyUpdate

    range_filter = request.query_params.get('range', 'week')
    now = timezone.now()

    if range_filter == 'today':
        date_from = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif range_filter == 'month':
        date_from = now - timedelta(days=30)
    else:  # week (default)
        date_from = now - timedelta(days=7)

    members = TeamMember.objects.filter(is_active=True).select_related('user').order_by('user__first_name')

    result = []
    for member in members:
        # Leads metrics
        all_leads = Lead.objects.filter(assigned_to=member)
        new_leads = all_leads.filter(created_at__gte=date_from)
        converted_leads = all_leads.filter(status='CONVERTED')
        total_leads = all_leads.count()
        converted_count = converted_leads.count()
        conversion_rate = round((converted_count / total_leads * 100) if total_leads > 0 else 0, 1)

        leads_by_status = {}
        for status_choice in Lead._meta.get_field('status').choices:
            count = all_leads.filter(status=status_choice[0]).count()
            if count > 0:
                leads_by_status[status_choice[0]] = count

        # Tasks metrics
        user_tasks = Task.objects.filter(assigned_to=member.user)
        today = now.date()
        overdue_tasks = user_tasks.filter(
            status__in=['TODO', 'IN_PROGRESS', 'BLOCKED'],
            due_date__lt=today
        )
        tasks_breakdown = {
            'total': user_tasks.count(),
            'done': user_tasks.filter(status='DONE').count(),
            'in_progress': user_tasks.filter(status='IN_PROGRESS').count(),
            'blocked': user_tasks.filter(status='BLOCKED').count(),
            'overdue': overdue_tasks.count(),
        }

        # Follow-ups metrics
        completed_today = FollowUp.objects.filter(
            created_by=member.user,
            completed=True,
            completed_at__gte=date_from
        ).count()

        upcoming = FollowUp.objects.filter(
            created_by=member.user,
            completed=False,
            scheduled_date__gte=now,
            scheduled_date__lte=now + timedelta(days=7)
        ).count()

        # Site updates (DailyUpdate by engineer)
        site_updates = DailyUpdate.objects.filter(engineer=member.user)
        updates_in_range = site_updates.filter(created_at__gte=date_from)

        result.append({
            'id': member.id,
            'name': member.user.get_full_name() or member.user.username,
            'role': member.get_role_display(),
            'leads': {
                'total': total_leads,
                'new_in_range': new_leads.count(),
                'by_status': leads_by_status,
                'converted': converted_count,
                'conversion_rate': conversion_rate,
            },
            'tasks': tasks_breakdown,
            'followups': {
                'completed_in_range': completed_today,
                'upcoming_7days': upcoming,
            },
            'site_updates': {
                'total': site_updates.count(),
                'in_range': updates_in_range.count(),
            },
        })

    return Response({'members': result, 'range': range_filter})


# ─── Admin: Combined Dashboard ────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def combined_dashboard(request):
    """
    GET /api/leads/dashboard/
    Returns all dashboard data in one call: KPIs, lead trends, status breakdown,
    recent activity, and top performers.
    RBAC: MANAGER only.
    """
    if not is_manager(request):
        return deny('Dashboard is available to Managers only.')

    from datetime import timedelta
    from django.db.models import Count, Sum as DSum
    from django.db.models.functions import TruncDate
    from projects.models import Project, Task

    now = timezone.now()
    today = now.date()
    week_ago = now - timedelta(days=7)

    # ─── KPIs ───────────────────────────────────────────────────────────────

    total_leads = Lead.objects.count()
    new_this_week = Lead.objects.filter(created_at__gte=week_ago).count()
    converted_leads = Lead.objects.filter(status='CONVERTED')
    converted_count = converted_leads.count()
    total_closed = converted_count + Lead.objects.filter(status='CLOSED').count()
    conversion_rate = round((converted_count / total_leads * 100) if total_leads > 0 else 0, 1)

    active_projects = Project.objects.filter(status='ACTIVE').count()

    # Revenue pipeline = sum of all active project values
    revenue_pipeline = float(Project.objects.filter(status='ACTIVE').aggregate(t=DSum('total_value'))['t'] or 0)

    # Overdue tasks (all team members)
    overdue_tasks = Task.objects.filter(
        status__in=['TODO', 'IN_PROGRESS', 'BLOCKED'],
        due_date__lt=today
    ).count()

    # Follow-ups scheduled for today
    follow_ups_today = FollowUp.objects.filter(
        completed=False,
        scheduled_date__date=today
    ).count()

    # Team size
    team_size = TeamMember.objects.filter(is_active=True).count()

    kpis = {
        'total_leads': total_leads,
        'new_this_week': new_this_week,
        'conversion_rate': conversion_rate,
        'active_projects': active_projects,
        'revenue_pipeline': revenue_pipeline,
        'overdue_tasks': overdue_tasks,
        'follow_ups_today': follow_ups_today,
        'team_size': team_size,
    }

    # ─── Lead Trend (last 7 days) ────────────────────────────────────────────

    lead_trend_data = (
        Lead.objects
        .filter(created_at__gte=week_ago)
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')
    )

    day_names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    lead_trend = []
    for i in range(7):
        day = week_ago.date() + timedelta(days=i)
        day_label = day_names[day.weekday()]
        count = next((d['count'] for d in lead_trend_data if d['date'] == day), 0)
        lead_trend.append({'date': day_label, 'count': count})

    # ─── Status Breakdown ────────────────────────────────────────────────────

    status_breakdown = [
        {'status': label, 'count': Lead.objects.filter(status=code).count()}
        for code, label in Lead.Status.choices
    ]

    # ─── Recent Activity (from AuditLog) ─────────────────────────────────────

    recent_logs = AuditLog.objects.all().order_by('-timestamp')[:20]
    recent_activity = [
        {
            'type': 'lead' if 'lead' in log.entity_name.lower() else 'task' if 'task' in log.entity_name.lower() else 'followup',
            'text': f'{log.action} on {log.entity_name}',
            'time': log.timestamp.isoformat(),
            'user': log.user.get_full_name() or log.user.username if log.user else 'System',
        }
        for log in recent_logs
    ]

    # ─── Top Performers ─────────────────────────────────────────────────────

    members = TeamMember.objects.filter(is_active=True).select_related('user').order_by('user__first_name')
    top_performers = []
    for member in members:
        all_leads = Lead.objects.filter(assigned_to=member)
        converted = all_leads.filter(status='CONVERTED').count()
        total = all_leads.count()
        conversion = round((converted / total * 100) if total > 0 else 0, 1)
        top_performers.append({
            'name': member.user.get_full_name() or member.user.username,
            'leads': total,
            'conversion': conversion,
        })

    top_performers.sort(key=lambda x: x['leads'], reverse=True)

    return Response({
        'kpis': kpis,
        'lead_trend': lead_trend,
        'status_breakdown': status_breakdown,
        'recent_activity': recent_activity,
        'top_performers': top_performers[:5],  # Top 5 performers
    })


# ─── Admin: Analytics CSV Export ──────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_analytics_csv(request):
    """
    GET /api/leads/analytics/export/?type=leads|pipeline|team
    Exports analytics data as CSV.
    Query params:
      - type: 'leads' (all leads), 'pipeline' (by status), 'team' (team performance)
      - from, to: optional date range (YYYY-MM-DD)
    RBAC: MANAGER only.
    """
    if not is_manager(request):
        return deny('Export is available to Managers only.')

    import csv
    from io import StringIO
    from datetime import datetime

    export_type = request.query_params.get('type', 'leads')
    from_date_str = request.query_params.get('from')
    to_date_str = request.query_params.get('to')

    try:
        from_date = datetime.strptime(from_date_str, '%Y-%m-%d').date() if from_date_str else None
        to_date = datetime.strptime(to_date_str, '%Y-%m-%d').date() if to_date_str else None
    except ValueError:
        from_date = None
        to_date = None

    output = StringIO()
    writer = csv.writer(output)

    if export_type == 'leads':
        # Export all leads
        writer.writerow(['ID', 'Name', 'Phone', 'Email', 'Status', 'Source', 'Budget', 'Project Type', 'Created', 'Assigned To'])
        qs = Lead.objects.select_related('assigned_to__user').all()
        if from_date:
            qs = qs.filter(created_at__gte=from_date)
        if to_date:
            qs = qs.filter(created_at__lte=to_date)

        for lead in qs:
            writer.writerow([
                str(lead.id),
                lead.name,
                lead.phone,
                lead.email or '',
                lead.get_status_display(),
                lead.get_lead_source_display(),
                lead.get_budget_display(),
                lead.get_project_type_display(),
                lead.created_at.strftime('%Y-%m-%d'),
                lead.assigned_to.user.get_full_name() if lead.assigned_to else '',
            ])

    elif export_type == 'pipeline':
        # Export leads by status
        writer.writerow(['Status', 'Count', 'Percentage'])
        qs = Lead.objects.all()
        if from_date:
            qs = qs.filter(created_at__gte=from_date)
        if to_date:
            qs = qs.filter(created_at__lte=to_date)

        total = qs.count()
        for status_code, status_label in Lead.Status.choices:
            count = qs.filter(status=status_code).count()
            percentage = round((count / total * 100) if total > 0 else 0, 1)
            writer.writerow([status_label, count, f'{percentage}%'])

    elif export_type == 'team':
        # Export team performance
        writer.writerow(['Team Member', 'Role', 'Total Leads', 'Converted', 'Conversion Rate %', 'Tasks Done', 'Follow-ups Done'])
        members = TeamMember.objects.filter(is_active=True).select_related('user').order_by('user__first_name')

        for member in members:
            all_leads = Lead.objects.filter(assigned_to=member)
            converted = all_leads.filter(status='CONVERTED').count()
            total_leads = all_leads.count()
            conversion_rate = round((converted / total_leads * 100) if total_leads > 0 else 0, 1)

            from projects.models import Task
            done_tasks = Task.objects.filter(assigned_to=member.user, status='DONE').count()

            followups_done = FollowUp.objects.filter(
                created_by=member.user,
                completed=True
            ).count()

            writer.writerow([
                member.user.get_full_name() or member.user.username,
                member.get_role_display(),
                total_leads,
                converted,
                f'{conversion_rate}%',
                done_tasks,
                followups_done,
            ])

    csv_data = output.getvalue()
    response = Response(csv_data, content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="analytics_{export_type}_{timezone.now().strftime("%Y%m%d")}.csv"'
    return response


# ─── Admin: Activity Feed ────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_feed(request):
    """
    GET /api/leads/activity/
    Returns last 20 audit log entries (activity feed).
    RBAC: Authenticated users.
    """
    logs = AuditLog.objects.all().order_by('-timestamp')[:20]
    serializer = AuditLogSerializer(logs, many=True)
    return Response({'activity': serializer.data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_task_simple(request):
    """
    POST /api/leads/tasks/create/
    Create a task for a team member.
    Body: {
        "title": "Task title",
        "description": "Task details",
        "assigned_to": 123,
        "status": "TODO",
        "due_date": "2026-05-20",
        "project_id": "uuid"
    }
    RBAC: MANAGER only.
    """
    if not is_manager(request):
        return deny('Only Managers can create tasks.')

    from projects.models import Project, ProjectPhase, Task

    try:
        title = request.data.get('title')
        description = request.data.get('description', '')
        assigned_to_id = request.data.get('assigned_to')
        status = request.data.get('status', 'TODO')
        due_date = request.data.get('due_date')
        project_id = request.data.get('project_id')

        # Validate required fields
        if not title:
            return Response({'error': 'Title is required'}, status=400)
        if not assigned_to_id:
            return Response({'error': 'Assignee is required'}, status=400)
        if not project_id:
            return Response({'error': 'Project is required'}, status=400)
        if not due_date:
            return Response({'error': 'Due date is required'}, status=400)

        # Get project and first phase
        project = Project.objects.get(id=project_id)
        phase = project.phases.first()

        if not phase:
            return Response({'error': 'Project has no phases'}, status=400)

        # Get assigned user
        from django.contrib.auth.models import User
        assigned_user = User.objects.get(id=assigned_to_id)

        # Create task
        task = Task.objects.create(
            milestone=phase,
            title=title,
            description=description,
            assigned_to=assigned_user,
            status=status,
            due_date=due_date,
            created_by=request.user,
        )

        return Response({
            'id': task.id,
            'title': task.title,
            'status': task.status,
            'assigned_to': task.assigned_to.id,
            'due_date': task.due_date,
            'message': 'Task created successfully'
        }, status=201)

    except Project.DoesNotExist:
        return Response({'error': 'Project not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)


# ─── New ViewSets ────────────────────────────────────────────────────────────

class RemarkViewSet(viewsets.ModelViewSet):
    queryset = Remark.objects.all()
    serializer_class = RemarkSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['lead']

    def perform_create(self, serializer):
        remark = serializer.save(created_by=self.request.user)
        lead = remark.lead
        if lead.assigned_to and lead.assigned_to.user != self.request.user:
            author = self.request.user.get_full_name() or self.request.user.username
            notify(
                lead.assigned_to.user,
                f"New remark on {lead.name}",
                f"{author} added a remark: \"{remark.text[:80]}{'…' if len(remark.text) > 80 else ''}\"",
            )

class InventoryUnitViewSet(viewsets.ModelViewSet):
    queryset = InventoryUnit.objects.all()
    serializer_class = InventoryUnitSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        project = self.request.query_params.get('project')
        if project:
            qs = qs.filter(project=project)
        return qs

class BookingDetailsViewSet(viewsets.ModelViewSet):
    queryset = BookingDetails.objects.all()
    serializer_class = BookingDetailsSerializer
    permission_classes = [IsAuthenticated]

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

class ChatMessageViewSet(viewsets.ModelViewSet):
    queryset = ChatMessage.objects.all()
    serializer_class = ChatMessageSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)


# ─── Bulk Lead Actions + CSV Export ──────────────────────────────────────────

import csv as _csv
from django.http import HttpResponse


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_assign_leads(request):
    """POST /api/leads/bulk-assign/  body: { ids: [uuid,...], assigned_to: int|null }"""
    ids = request.data.get('ids', [])
    assigned_to = request.data.get('assigned_to')
    if not isinstance(ids, list) or not ids:
        return Response({'error': 'ids required'}, status=400)
    member = None
    if assigned_to:
        try:
            member = TeamMember.objects.get(pk=assigned_to)
        except TeamMember.DoesNotExist:
            return Response({'error': 'team member not found'}, status=404)
    updated = Lead.objects.filter(id__in=ids).update(assigned_to=member)
    if member:
        notify(
            member.user,
            f"{updated} lead(s) assigned to you",
            f"{request.user.get_full_name() or request.user.username} bulk-assigned {updated} lead(s) to you.",
        )
    return Response({'updated': updated})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_update_status(request):
    """POST /api/leads/bulk-status/  body: { ids: [uuid,...], status: str }"""
    ids = request.data.get('ids', [])
    new_status = request.data.get('status')
    if not isinstance(ids, list) or not ids or not new_status:
        return Response({'error': 'ids and status required'}, status=400)
    valid = {s for s, _ in Lead.Status.choices}
    if new_status not in valid:
        return Response({'error': f'invalid status. Allowed: {sorted(valid)}'}, status=400)
    updated = Lead.objects.filter(id__in=ids).update(status=new_status)
    return Response({'updated': updated})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bulk_delete_leads(request):
    """POST /api/leads/bulk-delete/  body: { ids: [uuid,...] }"""
    ids = request.data.get('ids', [])
    if not isinstance(ids, list) or not ids:
        return Response({'error': 'ids required'}, status=400)
    deleted, _ = Lead.objects.filter(id__in=ids).delete()
    return Response({'deleted': deleted})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_leads_csv(request):
    """GET /api/leads/export-csv/  Returns all leads as a CSV download."""
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="leads_export.csv"'

    writer = _csv.writer(response)
    writer.writerow([
        'ID', 'Name', 'Email', 'Phone', 'Status', 'Budget', 'Project Type',
        'Property Category', 'Lead Source', 'Assigned To', 'Notes', 'Created At',
    ])

    role = get_team_role(request)
    qs = Lead.objects.select_related('assigned_to', 'assigned_to__user').all()
    if role == 'SALES':
        try:
            qs = qs.filter(assigned_to=request.user.team_profile)
        except Exception:
            qs = qs.none()
    if role == 'DESIGN_CONSULTANT':
        qs = qs.none()

    for lead in qs:
        writer.writerow([
            str(lead.id), lead.name, lead.email, lead.phone, lead.status,
            lead.budget, lead.project_type, getattr(lead, 'property_category', '') or '',
            lead.lead_source,
            (lead.assigned_to.user.get_full_name() or lead.assigned_to.user.username) if lead.assigned_to else '',
            (lead.notes or '').replace('\n', ' ')[:500],
            lead.created_at.isoformat(),
        ])
    return response


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """POST /api/leads/notifications/mark-all-read/  Marks all the user's notifications as read."""
    updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({'updated': updated})
