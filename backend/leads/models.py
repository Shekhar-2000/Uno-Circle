import uuid
from django.db import models
from django.conf import settings


class TeamMember(models.Model):
    """
    Team members who can be assigned to leads.
    Links to Django's built-in User model.
    """

    class Role(models.TextChoices):
        SALES = 'SALES', 'Sales'
        DESIGN_CONSULTANT = 'DESIGN_CONSULTANT', 'Design Consultant'
        MANAGER = 'MANAGER', 'Manager'

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='team_profile',
    )
    role = models.CharField(max_length=25, choices=Role.choices, default=Role.SALES)
    phone = models.CharField(max_length=20, blank=True, default='')
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['user__first_name']
        verbose_name = 'Team Member'
        verbose_name_plural = 'Team Members'

    def __str__(self):
        name = self.user.get_full_name() or self.user.username
        return f"{name} ({self.get_role_display()})"


class Lead(models.Model):
    """
    Core Lead Object for Uno Suite CRM.
    Captures prospective client data from all channels.
    """

    class ProjectType(models.TextChoices):
        COMMERCIAL = 'COMMERCIAL', 'Commercial'
        RESIDENTIAL = 'RESIDENTIAL', 'Residential'

    class LeadSource(models.TextChoices):
        INSTAGRAM = 'INSTAGRAM', 'Instagram'
        FACEBOOK_ADS = 'FACEBOOK_ADS', 'Facebook Ads'
        WEBSITE = 'WEBSITE', 'Website'
        WHATSAPP = 'WHATSAPP', 'WhatsApp'
        REFERRAL = 'REFERRAL', 'Referral'
        OTHER = 'OTHER', 'Other'

    class Status(models.TextChoices):
        NEW = 'NEW', 'New'
        CONTACTED = 'CONTACTED', 'Contacted'
        QUALIFIED = 'QUALIFIED', 'Qualified'
        PROPOSAL_SENT = 'PROPOSAL_SENT', 'Proposal Sent'
        CONTRACT_SIGNED = 'CONTRACT_SIGNED', 'Contract Signed'
        DEPOSIT_RECEIVED = 'DEPOSIT_RECEIVED', 'Deposit Received'
        WON = 'WON', 'Won'
        LOST = 'LOST', 'Lost'

    class Budget(models.TextChoices):
        UNDER_50L = 'UNDER_50L', 'Under ₹50L'
        L50_1CR = '50L_1CR', '₹50L – ₹1Cr'
        CR1_3CR = '1CR_3CR', '₹1Cr – ₹3Cr'
        CR3_5CR = '3CR_5CR', '₹3Cr – ₹5Cr'
        ABOVE_5CR = 'ABOVE_5CR', 'Above ₹5Cr'

    class PropertyCategory(models.TextChoices):
        FLAT        = 'FLAT',        'Flat / Apartment'
        PLOT        = 'PLOT',        'Plot / Land'
        HOUSE       = 'HOUSE',       'Independent House'
        VILLA       = 'VILLA',       'Villa'
        BUNGALOW    = 'BUNGALOW',    'Bungalow'
        PENTHOUSE   = 'PENTHOUSE',   'Penthouse'
        OFFICE      = 'OFFICE',      'Commercial Office'
        SHOP        = 'SHOP',        'Shop / Showroom'
        OTHER       = 'OTHER',       'Other'

    class ValueDropChannel(models.TextChoices):
        NONE = 'NONE', 'None'
        EMAIL = 'EMAIL', 'Email'
        WHATSAPP = 'WHATSAPP', 'WhatsApp'
        BOTH = 'BOTH', 'Both'

    # Identity
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=20)

    # Classification
    budget = models.CharField(max_length=20, choices=Budget.choices)
    project_type = models.CharField(max_length=20, choices=ProjectType.choices)
    lead_source = models.CharField(
        max_length=20, choices=LeadSource.choices, default=LeadSource.WEBSITE
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.NEW
    )

    property_category = models.CharField(
        max_length=20,
        choices=PropertyCategory.choices,
        blank=True,
        default='',
    )

    # Assignment
    assigned_to = models.ForeignKey(
        TeamMember,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leads',
    )

    # Automation
    value_drop_sent = models.BooleanField(default=False)
    value_drop_sent_at = models.DateTimeField(blank=True, null=True)
    value_drop_channel = models.CharField(
        max_length=10,
        choices=ValueDropChannel.choices,
        default=ValueDropChannel.NONE,
    )

    # Internal
    notes = models.TextField(blank=True, default='')

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Lead'
        verbose_name_plural = 'Leads'

    def __str__(self):
        return f"{self.name} — {self.project_type} ({self.status})"


class FollowUp(models.Model):
    """
    Scheduled follow-up tasks for leads.
    """
    lead = models.ForeignKey(
        Lead,
        on_delete=models.CASCADE,
        related_name='followups',
    )
    scheduled_date = models.DateTimeField()
    note = models.TextField(blank=True, default='')
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_followups',
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['scheduled_date']
        verbose_name = 'Follow-Up'
        verbose_name_plural = 'Follow-Ups'

    def __str__(self):
        status = '✓' if self.completed else '○'
        return f"{status} {self.lead.name} — {self.scheduled_date:%d %b %Y}"
