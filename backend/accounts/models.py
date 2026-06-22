from datetime import timedelta
from django.conf import settings
from django.db import models
from django.utils import timezone


PLAN_PRICES = {
    'starter': 299900,   # ₹2,999 in paise
    'pro':     799900,   # ₹7,999 in paise
    'business': 1899900, # ₹18,999 in paise
}


class Organization(models.Model):
    class Plan(models.TextChoices):
        STARTER = 'starter', 'Starter'
        PRO = 'pro', 'Pro'
        BUSINESS = 'business', 'Business'

    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, blank=True, default='')
    plan = models.CharField(max_length=20, choices=Plan.choices, default=Plan.PRO)

    trial_started_at = models.DateTimeField(default=timezone.now)
    trial_ends_at = models.DateTimeField()

    # Payment fields
    is_paid = models.BooleanField(default=False)
    paid_until = models.DateTimeField(null=True, blank=True)
    razorpay_subscription_id = models.CharField(max_length=100, blank=True, default='')

    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='organization',
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Organization'
        verbose_name_plural = 'Organizations'

    def save(self, *args, **kwargs):
        if not self.trial_ends_at:
            self.trial_ends_at = (self.trial_started_at or timezone.now()) + timedelta(days=14)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.get_plan_display()})"

    @property
    def trial_active(self):
        return timezone.now() < self.trial_ends_at

    @property
    def is_active(self):
        now = timezone.now()
        if now < self.trial_ends_at:
            return True
        return bool(self.is_paid and self.paid_until and now < self.paid_until)

    @property
    def trial_days_left(self):
        delta = self.trial_ends_at - timezone.now()
        return max(0, delta.days)
