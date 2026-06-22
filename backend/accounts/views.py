import re
from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Organization


VALID_PLANS = {'starter', 'pro', 'business'}

PLAN_FEATURES = {
    'starter': {'max_leads': 200, 'team_members': 2, 'label': 'Starter — ₹2,999/mo'},
    'pro':     {'max_leads': None, 'team_members': 10, 'label': 'Pro — ₹7,999/mo'},
    'business':{'max_leads': None, 'team_members': None, 'label': 'Business — ₹18,999/mo'},
}


def _send_welcome_email(user, org):
    plan_label = PLAN_FEATURES.get(org.plan, {}).get('label', org.get_plan_display())
    subject = f"Welcome to Uno Circle, {user.first_name or user.username}!"
    body = f"""Hi {user.first_name or user.username},

Welcome to Uno Circle — your 14-day free trial on the {plan_label} plan has started!

Here's how to get started in the next 15 minutes:

1. Log in at https://unosuite.in/login
2. Add your first lead from the CRM Dashboard
3. Invite your team members (Settings → Team)
4. Connect your Facebook Lead Ads (optional)

Your trial runs until {org.trial_ends_at.strftime('%d %B %Y')} — no credit card required.

Need help? Reply to this email or WhatsApp us at +91 98765 00000.

— Team Uno Circle
https://unosuite.in
"""
    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@unosuite.in'),
            recipient_list=[user.email],
            fail_silently=True,
        )
    except Exception:
        pass


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    """
    POST /api/auth/register/
    Body: { name, company, phone, email, password, plan }
    Creates a User + Organization, starts a 14-day trial, returns JWT tokens.
    """
    data = request.data or {}
    name = (data.get('name') or '').strip()
    company = (data.get('company') or '').strip()
    phone = (data.get('phone') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    plan = (data.get('plan') or 'pro').strip().lower()

    errors = {}
    if not name:
        errors['name'] = 'Full name is required.'
    if not company:
        errors['company'] = 'Company name is required.'
    if not phone:
        errors['phone'] = 'Phone is required.'
    if not email or not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        errors['email'] = 'A valid email is required.'
    if not password or len(password) < 8:
        errors['password'] = 'Password must be at least 8 characters.'
    if plan not in VALID_PLANS:
        plan = 'pro'

    if User.objects.filter(username=email).exists() or User.objects.filter(email=email).exists():
        errors['email'] = 'An account with this email already exists.'

    if errors:
        return Response({'success': False, 'errors': errors}, status=status.HTTP_400_BAD_REQUEST)

    first_name, _, last_name = name.partition(' ')
    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=email,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                is_staff=True,
            )
            org = Organization.objects.create(
                name=company,
                phone=phone,
                plan=plan,
                owner=user,
            )
    except IntegrityError:
        return Response(
            {'success': False, 'errors': {'email': 'An account with this email already exists.'}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    _send_welcome_email(user, org)

    refresh = RefreshToken.for_user(user)
    refresh['is_staff'] = True
    refresh['name'] = user.get_full_name() or user.username
    access = refresh.access_token
    access['is_staff'] = True
    access['name'] = user.get_full_name() or user.username

    return Response(
        {
            'success': True,
            'message': f"Welcome to Uno Circle, {first_name}! Your 14-day {org.get_plan_display()} trial has started.",
            'access': str(access),
            'refresh': str(refresh),
            'is_staff': True,
            'name': user.get_full_name() or user.username,
            'organization': {
                'id': org.id,
                'name': org.name,
                'plan': org.plan,
                'is_paid': org.is_paid,
                'is_active': org.is_active,
                'trial_ends_at': org.trial_ends_at.isoformat(),
                'trial_days_left': org.trial_days_left,
                'paid_until': None,
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    """GET /api/auth/me/ — returns current user + org status for trial banner."""
    user = request.user
    try:
        org = user.organization
    except Organization.DoesNotExist:
        return Response({'error': 'No organization found.'}, status=status.HTTP_404_NOT_FOUND)

    return Response({
        'id': user.id,
        'name': user.get_full_name() or user.username,
        'email': user.email,
        'organization': {
            'id': org.id,
            'name': org.name,
            'plan': org.plan,
            'plan_label': org.get_plan_display(),
            'is_paid': org.is_paid,
            'is_active': org.is_active,
            'trial_ends_at': org.trial_ends_at.isoformat(),
            'trial_days_left': org.trial_days_left,
            'paid_until': org.paid_until.isoformat() if org.paid_until else None,
        },
    })
