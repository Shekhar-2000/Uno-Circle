import hashlib
import hmac
import json

from datetime import timedelta

import razorpay
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from accounts.models import PLAN_PRICES
from .models import Payment


def _razorpay_client():
    return razorpay.Client(auth=(
        settings.RAZORPAY_KEY_ID,
        settings.RAZORPAY_KEY_SECRET,
    ))


def _send_payment_email(user, org, amount_paise):
    amount_rupees = amount_paise // 100
    plan_label = org.get_plan_display()
    subject = f"Payment confirmed — {plan_label} plan activated"
    body = f"""Hi {user.first_name or user.username},

Your payment of ₹{amount_rupees:,} has been received.

Plan: {plan_label}
Active until: {org.paid_until.strftime('%d %B %Y')}

You now have full access to Uno Circle CRM.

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
@permission_classes([IsAuthenticated])
def create_order(request):
    """
    POST /api/payments/create-order/
    Body: { plan: 'starter' | 'pro' | 'business' }
    Returns Razorpay order_id + amount for checkout.
    """
    plan = (request.data.get('plan') or '').strip().lower()
    if plan not in PLAN_PRICES:
        return Response({'error': 'Invalid plan.'}, status=status.HTTP_400_BAD_REQUEST)

    amount = PLAN_PRICES[plan]
    try:
        client = _razorpay_client()
        order = client.order.create({
            'amount': amount,
            'currency': 'INR',
            'notes': {
                'plan': plan,
                'user_id': str(request.user.id),
                'org': request.user.organization.name if hasattr(request.user, 'organization') else '',
            },
        })
    except Exception as e:
        return Response({'error': f'Could not create payment order: {e}'}, status=status.HTTP_502_BAD_GATEWAY)

    Payment.objects.create(
        user=request.user,
        plan=plan,
        razorpay_order_id=order['id'],
        amount_paise=amount,
    )

    return Response({
        'order_id': order['id'],
        'amount': amount,
        'currency': 'INR',
        'key_id': settings.RAZORPAY_KEY_ID,
        'plan': plan,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_payment(request):
    """
    POST /api/payments/verify/
    Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    Verifies HMAC signature, activates plan for 31 days.
    """
    order_id  = request.data.get('razorpay_order_id', '')
    payment_id = request.data.get('razorpay_payment_id', '')
    signature  = request.data.get('razorpay_signature', '')

    # Verify HMAC-SHA256 signature
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        f"{order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, signature):
        return Response({'error': 'Payment verification failed.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        payment = Payment.objects.get(razorpay_order_id=order_id, user=request.user)
    except Payment.DoesNotExist:
        return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    payment.razorpay_payment_id = payment_id
    payment.razorpay_signature = signature
    payment.status = Payment.Status.CAPTURED
    payment.save(update_fields=['razorpay_payment_id', 'razorpay_signature', 'status', 'updated_at'])

    org = request.user.organization
    org.plan = payment.plan
    org.is_paid = True
    org.paid_until = timezone.now() + timedelta(days=31)
    org.save(update_fields=['plan', 'is_paid', 'paid_until'])

    _send_payment_email(request.user, org, payment.amount_paise)

    return Response({
        'success': True,
        'message': f"Payment successful! Your {org.get_plan_display()} plan is now active.",
        'organization': {
            'plan': org.plan,
            'plan_label': org.get_plan_display(),
            'is_paid': org.is_paid,
            'is_active': org.is_active,
            'paid_until': org.paid_until.isoformat(),
        },
    })


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def razorpay_webhook(request):
    """
    POST /api/payments/webhook/
    Razorpay webhook — verifies X-Razorpay-Signature and handles payment.captured.
    """
    webhook_secret = getattr(settings, 'RAZORPAY_WEBHOOK_SECRET', '')
    if webhook_secret:
        sig = request.headers.get('X-Razorpay-Signature', '')
        expected = hmac.new(
            webhook_secret.encode(),
            request.body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, sig):
            return Response({'error': 'Invalid signature'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        payload = json.loads(request.body)
    except Exception:
        return Response({'error': 'Bad payload'}, status=status.HTTP_400_BAD_REQUEST)

    event = payload.get('event')
    if event == 'payment.captured':
        entity = payload.get('payload', {}).get('payment', {}).get('entity', {})
        order_id = entity.get('order_id')
        payment_id = entity.get('id')
        try:
            payment = Payment.objects.get(razorpay_order_id=order_id)
            if payment.status != Payment.Status.CAPTURED:
                payment.razorpay_payment_id = payment_id
                payment.status = Payment.Status.CAPTURED
                payment.save(update_fields=['razorpay_payment_id', 'status', 'updated_at'])

                org = payment.user.organization
                org.plan = payment.plan
                org.is_paid = True
                org.paid_until = timezone.now() + timedelta(days=31)
                org.save(update_fields=['plan', 'is_paid', 'paid_until'])
        except Payment.DoesNotExist:
            pass

    return Response({'status': 'ok'})
