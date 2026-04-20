import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


class Project(models.Model):
    """
    An active project created when a Lead is marked as WON.
    Links to the original Lead and gives the client a portal.
    """

    class Phase(models.TextChoices):
        DESIGN = 'DESIGN', 'Design'
        PROCUREMENT = 'PROCUREMENT', 'Procurement'
        EXECUTION = 'EXECUTION', 'Execution'
        HANDOVER = 'HANDOVER', 'Handover'

    class Status(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active'
        ON_HOLD = 'ON_HOLD', 'On Hold'
        COMPLETED = 'COMPLETED', 'Completed'
        CANCELLED = 'CANCELLED', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lead = models.OneToOneField(
        'leads.Lead',
        on_delete=models.CASCADE,
        related_name='project',
    )
    client_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='client_projects',
    )

    project_name = models.CharField(max_length=255)
    project_type = models.CharField(max_length=20, blank=True, default='')
    address = models.TextField(blank=True, default='')
    total_value = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    current_phase = models.CharField(
        max_length=20,
        choices=Phase.choices,
        default=Phase.DESIGN,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    portal_slug = models.SlugField(max_length=64, unique=True, editable=False)
    start_date = models.DateField(blank=True, null=True)
    expected_completion = models.DateField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Project'
        verbose_name_plural = 'Projects'

    def __str__(self):
        return f"{self.project_name} — {self.get_current_phase_display()} ({self.get_status_display()})"

    def save(self, *args, **kwargs):
        if not self.portal_slug:
            self.portal_slug = uuid.uuid4().hex[:12]
        super().save(*args, **kwargs)


class ProjectPhase(models.Model):
    """
    Individual phase within a project's timeline.
    """

    class Status(models.TextChoices):
        NOT_STARTED = 'NOT_STARTED', 'Not Started'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='phases',
    )
    phase_name = models.CharField(max_length=50)
    order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NOT_STARTED,
    )
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    notes = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['order']
        verbose_name = 'Project Phase'
        verbose_name_plural = 'Project Phases'

    def __str__(self):
        return f"{self.project.project_name} — {self.phase_name} ({self.get_status_display()})"


class Document(models.Model):
    """
    Files uploaded for a project (contracts, BOQ, renders, blueprints, invoices).
    """

    class Category(models.TextChoices):
        CONTRACT = 'CONTRACT', 'Contract'
        BOQ = 'BOQ', 'Bill of Quantities'
        RENDER_3D = 'RENDER_3D', '3D Render'
        BLUEPRINT = 'BLUEPRINT', 'Blueprint'
        INVOICE = 'INVOICE', 'Invoice'
        OTHER = 'OTHER', 'Other'

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='documents',
    )
    title = models.CharField(max_length=255)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHER,
    )
    file = models.FileField(upload_to='projects/documents/%Y/%m/')
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    is_visible_to_client = models.BooleanField(default=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-uploaded_at']
        verbose_name = 'Document'
        verbose_name_plural = 'Documents'

    def __str__(self):
        return f"{self.title} ({self.get_category_display()}) — {self.project.project_name}"


class PaymentMilestone(models.Model):
    """
    Payment milestones for a project — tracks amounts due and paid.
    """

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        PAID = 'PAID', 'Paid'
        OVERDUE = 'OVERDUE', 'Overdue'

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='milestones',
    )
    title = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    due_date = models.DateField(blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    paid_date = models.DateField(blank=True, null=True)
    payment_reference = models.CharField(max_length=100, blank=True, default='')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']
        verbose_name = 'Payment Milestone'
        verbose_name_plural = 'Payment Milestones'

    def __str__(self):
        return f"{self.title} — ₹{self.amount:,.0f} ({self.get_status_display()})"


class PortalInvitation(models.Model):
    """
    Secure invitation token for client portal signup.
    Link expires in 7 days.
    """
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    project = models.OneToOneField(
        Project,
        on_delete=models.CASCADE,
        related_name='invitation',
    )
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def is_expired(self):
        return timezone.now() > self.expires_at

    class Meta:
        verbose_name = 'Portal Invitation'
        verbose_name_plural = 'Portal Invitations'

    def __str__(self):
        return f"Invite: {self.project.project_name} ({'Used' if self.is_used else 'Pending'})"
