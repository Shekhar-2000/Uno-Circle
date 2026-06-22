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
    Core Lead Object for Uno Circle CRM.
    Captures prospective client data from all channels.
    """

    class ProjectType(models.TextChoices):
        COMMERCIAL = 'COMMERCIAL', 'Commercial'
        RESIDENTIAL = 'RESIDENTIAL', 'Residential'

    class LeadSource(models.TextChoices):
        ADS = 'ADS', 'Ads'
        CHANNEL_PARTNER = 'CHANNEL_PARTNER', 'Channel Partner'
        WARM_LEADS = 'WARM_LEADS', 'Warm Leads'
        COLD_LEADS = 'COLD_LEADS', 'Cold Leads'
        OTHER = 'OTHER', 'Other'

    class Status(models.TextChoices):
        COLD = 'COLD', 'Cold'
        CLOSED = 'CLOSED', 'Closed'
        WARM = 'WARM', 'Warm'
        INTENT = 'INTENT', 'Intent'
        CP = 'CP', 'CP'
        SITE_VISITED = 'SITE_VISITED', 'Site Visited'
        CONVERTED = 'CONVERTED', 'Converted'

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
        max_length=20, choices=LeadSource.choices, default=LeadSource.OTHER
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.COLD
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
    last_whatsapp_followup = models.DateTimeField(blank=True, null=True)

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
    reminder_sent = models.BooleanField(default=False)
    reminder_sent_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_followups',
    )

    class TaskType(models.TextChoices):
        FOLLOW_UP = 'FOLLOW_UP', 'Follow Up'
        MEETING = 'MEETING', 'Meeting'
        CALL = 'CALL', 'Call'
        SITE_VISIT = 'SITE_VISIT', 'Site Visit'
        GENERAL = 'GENERAL', 'General'

    class TaskStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETE = 'COMPLETE', 'Complete'

    task_type = models.CharField(max_length=20, choices=TaskType.choices, default=TaskType.FOLLOW_UP)
    status = models.CharField(max_length=20, choices=TaskStatus.choices, default=TaskStatus.PENDING)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['scheduled_date']
        verbose_name = 'Follow-Up'
        verbose_name_plural = 'Follow-Ups'

    def __str__(self):
        status = '✓' if self.completed else '○'
        return f"{status} {self.lead.name} — {self.scheduled_date:%d %b %Y}"


class Remark(models.Model):
    """
    Chronological notes/remarks for a lead.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name='remarks_timeline')
    text = models.TextField()
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Remark'
        verbose_name_plural = 'Remarks'

    def __str__(self):
        return f"Remark on {self.lead.name} at {self.created_at:%d %b %Y}"


class InventoryUnit(models.Model):
    """
    Inventory management for projects.
    """
    class UnitStatus(models.TextChoices):
        AVAILABLE = 'AVAILABLE', 'Available'
        SOLD = 'SOLD', 'Sold'
        RESERVED = 'RESERVED', 'Reserved'
        BLOCKED = 'BLOCKED', 'Blocked'

    class UnitType(models.TextChoices):
        PLOT = 'PLOT', 'Plot'
        VILLA = 'VILLA', 'Villa'
        APARTMENT = 'APARTMENT', 'Apartment'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.CharField(max_length=100) # Could be FK to a Project model if needed
    unit_number = models.CharField(max_length=50)
    status = models.CharField(max_length=20, choices=UnitStatus.choices, default=UnitStatus.AVAILABLE)
    size_sqft = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    unit_type = models.CharField(max_length=20, choices=UnitType.choices, default=UnitType.PLOT)
    price = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    
    sold_to = models.ForeignKey(Lead, on_delete=models.SET_NULL, null=True, blank=True, related_name='inventory_units')
    sold_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['project', 'unit_number']
        verbose_name = 'Inventory Unit'
        verbose_name_plural = 'Inventory Units'

    def __str__(self):
        return f"{self.project} - {self.unit_number} ({self.status})"


class BookingDetails(models.Model):
    """
    Booking information capturing KYC and payment details.
    """
    class PaymentMode(models.TextChoices):
        CASH = 'CASH', 'Cash'
        CHEQUE = 'CHEQUE', 'Cheque'
        ONLINE = 'ONLINE', 'Online'

    class PaymentStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        PAID = 'PAID', 'Paid'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lead = models.OneToOneField(Lead, on_delete=models.CASCADE, related_name='booking_details')
    inventory_unit = models.ForeignKey(InventoryUnit, on_delete=models.SET_NULL, null=True, blank=True)

    # Applicant details
    applicant_name = models.CharField(max_length=255)
    father_spouse_name = models.CharField(max_length=255, blank=True, default='')
    dob = models.DateField(null=True, blank=True)
    pan_number = models.CharField(max_length=20, blank=True, default='')
    aadhar_number = models.CharField(max_length=20, blank=True, default='')
    
    # Payment details
    booking_amount = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    payment_mode = models.CharField(max_length=20, choices=PaymentMode.choices, default=PaymentMode.ONLINE)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    transaction_no = models.CharField(max_length=100, blank=True, default='')
    bank_name = models.CharField(max_length=100, blank=True, default='')
    payment_date = models.DateField(null=True, blank=True)

    # Declarations
    declaration_confirmed = models.BooleanField(default=False)
    signature_url = models.URLField(max_length=500, blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Booking Detail'
        verbose_name_plural = 'Booking Details'

    def __str__(self):
        return f"Booking: {self.applicant_name}"


class AuditLog(models.Model):
    """
    Tracks actions in the system.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=255)
    entity_id = models.CharField(max_length=50, blank=True, default='')
    entity_name = models.CharField(max_length=100, blank=True, default='')
    details = models.TextField(blank=True, default='')
    
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Audit Log'
        verbose_name_plural = 'Audit Logs'

    def __str__(self):
        return f"{self.user} - {self.action} at {self.timestamp:%Y-%m-%d %H:%M}"


class Notification(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=255)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification for {self.user}: {self.title}"


class ChatMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_messages', null=True, blank=True)
    text = models.TextField()
    task = models.ForeignKey(FollowUp, on_delete=models.SET_NULL, null=True, blank=True, related_name='chat_messages')
    is_read = models.BooleanField(default=False)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"Message from {self.sender} to {self.receiver}"
