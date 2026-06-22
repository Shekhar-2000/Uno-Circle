"""
Deal Won Handshake — Uno Circle CRM
Automates the transition from Lead ➜ Active Project when a deal is won.
"""
import logging
import secrets
import string
from django.utils import timezone
from datetime import timedelta

from projects.models import Project, ProjectPhase, PortalInvitation
from .welcome_email import send_portal_invitation_email

logger = logging.getLogger(__name__)

# Default project phases
DEFAULT_PHASES = [
    {'phase_name': 'Design', 'order': 1},
    {'phase_name': 'Procurement', 'order': 2},
    {'phase_name': 'Execution', 'order': 3},
    {'phase_name': 'Handover', 'order': 4},
]


def _generate_password(length: int = 10) -> str:
    """Generate a secure random password."""
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


def _create_client_username(lead) -> str:
    """
    Create a unique username for the client.
    Priority: email prefix → phone → name-based
    """
    if lead.email:
        base = lead.email.split('@')[0].lower()
    elif lead.phone:
        cleaned = ''.join(filter(str.isdigit, lead.phone))[-10:]
        base = f"client_{cleaned}"
    else:
        base = lead.name.lower().replace(' ', '_')[:20]

    # Ensure uniqueness
    username = base
    counter = 1
    while User.objects.filter(username=username).exists():
        username = f"{base}_{counter}"
        counter += 1

    return username


def handle_deal_won(lead) -> dict:
    """
    The Deal Won Handshake — triggered when a lead's status is set to WON.

    Actions:
    1. Creates a Django User for the client
    2. Creates a Project linked to the Lead
    3. Creates default ProjectPhases (Design → Procurement → Execution → Handover)
    4. Sends "Welcome Home" email with portal credentials

    Returns:
        dict with 'project_id', 'username', 'portal_slug', 'email_sent'
    """
    # Check if a project already exists for this lead
    if hasattr(lead, 'project'):
        try:
            existing = lead.project
            logger.info(f"[DealWon] Project already exists for lead {lead.id}: {existing.id}")
            return {
                'project_id': str(existing.id),
                'username': existing.client_user.username if existing.client_user else None,
                'portal_slug': existing.portal_slug,
                'email_sent': False,
                'already_existed': True,
            }
        except Project.DoesNotExist:
            pass

    logger.info(f"[DealWon] Processing deal won for lead: {lead.name} ({lead.id})")

    logger.info(f"[DealWon] Processing deal won for lead: {lead.name} ({lead.id})")

    # ── Step 1: Create project ────────────────────────────────────────────
    project = Project.objects.create(
        lead=lead,
        project_name=f"{lead.name} — {lead.get_project_type_display()} Project",
        project_type=lead.project_type,
        start_date=timezone.now().date(),
        current_phase='DESIGN',
        status='ACTIVE',
    )
    logger.info(f"[DealWon] Project created: {project.id} (slug: {project.portal_slug})")

    # ── Step 2: Create Portal Invitation ──────────────────────────────────
    invitation = PortalInvitation.objects.create(
        project=project,
        expires_at=timezone.now() + timedelta(days=7)
    )
    logger.info(f"[DealWon] Portal invitation created (Token: {invitation.token})")

    # ── Step 3: Create default phases ─────────────────────────────────────
    phases = []
    for phase_data in DEFAULT_PHASES:
        phase = ProjectPhase.objects.create(
            project=project,
            phase_name=phase_data['phase_name'],
            order=phase_data['order'],
            status='IN_PROGRESS' if phase_data['order'] == 1 else 'NOT_STARTED',
        )
        phases.append(phase)
    logger.info(f"[DealWon] {len(phases)} phases created for project {project.id}")

    # ── Step 4: Send Signup Invitation email ──────────────────────────────
    email_sent = False
    try:
        email_sent = send_portal_invitation_email(lead, project, invitation)
    except Exception as e:
        logger.error(f"[DealWon] Signup invitation email failed for {lead.id}: {e}")

    return {
        'project_id': str(project.id),
        'invitation_token': str(invitation.token),
        'portal_slug': project.portal_slug,
        'email_sent': email_sent,
        'already_existed': False,
    }
