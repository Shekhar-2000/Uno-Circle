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
    Construction milestone within a project's timeline (Foundation, Slab, Finishing, Handover…).
    """

    class Status(models.TextChoices):
        NOT_STARTED = 'NOT_STARTED', 'Not Started'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'
        DELAYED = 'DELAYED', 'Delayed'

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='phases',
    )
    phase_name = models.CharField(max_length=100)
    order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NOT_STARTED,
    )
    planned_start = models.DateField(blank=True, null=True)
    planned_end = models.DateField(blank=True, null=True)
    actual_start = models.DateField(blank=True, null=True)
    actual_end = models.DateField(blank=True, null=True)
    completion_percentage = models.PositiveSmallIntegerField(default=0)
    notes = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['order']
        verbose_name = 'Project Milestone'
        verbose_name_plural = 'Project Milestones'

    def __str__(self):
        return f"{self.project.project_name} — {self.phase_name} ({self.get_status_display()})"

    @property
    def is_delayed(self):
        from django.utils import timezone
        return (
            self.planned_end is not None
            and self.status != self.Status.COMPLETED
            and self.planned_end < timezone.now().date()
        )


class Task(models.Model):
    """
    A task inside a milestone, assigned to a team member.
    Shown on the To Do / In Progress / Blocked / Done board.
    """

    class Status(models.TextChoices):
        TODO = 'TODO', 'To Do'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        BLOCKED = 'BLOCKED', 'Blocked'
        DONE = 'DONE', 'Done'

    milestone = models.ForeignKey(
        ProjectPhase,
        on_delete=models.CASCADE,
        related_name='tasks',
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assigned_tasks',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='created_tasks',
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.TODO)
    due_date = models.DateField(blank=True, null=True)
    reminder_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['due_date', 'created_at']
        verbose_name = 'Task'
        verbose_name_plural = 'Tasks'

    def __str__(self):
        return f"{self.title} [{self.get_status_display()}] — {self.milestone.phase_name}"

    @property
    def is_overdue(self):
        from django.utils import timezone
        return (
            self.due_date is not None
            and self.status != self.Status.DONE
            and self.due_date < timezone.now().date()
        )


class DailyUpdate(models.Model):
    """
    Site engineer's daily progress log for a project.
    """
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='daily_updates',
    )
    date = models.DateField()
    engineer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='daily_updates',
    )
    worker_count = models.PositiveIntegerField(default=0)
    work_done = models.TextField()
    issues = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date']
        unique_together = ['project', 'date']
        verbose_name = 'Daily Update'
        verbose_name_plural = 'Daily Updates'

    def __str__(self):
        return f"{self.project.project_name} — {self.date} ({self.worker_count} workers)"


class DailyPhoto(models.Model):
    """
    Site photo attached to a daily update.
    """
    update = models.ForeignKey(
        DailyUpdate,
        on_delete=models.CASCADE,
        related_name='photos',
    )
    image = models.ImageField(upload_to='projects/site_photos/%Y/%m/')
    caption = models.CharField(max_length=255, blank=True, default='')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['uploaded_at']
        verbose_name = 'Site Photo'
        verbose_name_plural = 'Site Photos'

    def __str__(self):
        return f"Photo — {self.update.project.project_name} {self.update.date}"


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


class InspectionItem(models.Model):
    """
    Quality inspection checklist item for a project phase.
    Tracks completion status, notes, and photo evidence.
    """

    class Category(models.TextChoices):
        STRUCTURAL = 'STRUCTURAL', 'Structural'
        ELECTRICAL = 'ELECTRICAL', 'Electrical'
        PLUMBING = 'PLUMBING', 'Plumbing'
        FINISHING = 'FINISHING', 'Finishing'
        SAFETY = 'SAFETY', 'Safety'
        OTHER = 'OTHER', 'Other'

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        PASS = 'PASS', 'Pass'
        FAIL = 'FAIL', 'Fail'
        NA = 'NA', 'N/A'

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='inspection_items',
    )
    phase = models.ForeignKey(
        ProjectPhase,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inspection_items',
    )
    title = models.CharField(max_length=200)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHER,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    checked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inspection_checks',
    )
    checked_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    photo = models.ImageField(
        upload_to='projects/inspection/%Y/%m/',
        null=True,
        blank=True,
    )
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', 'created_at']
        verbose_name = 'Inspection Item'
        verbose_name_plural = 'Inspection Items'

    def __str__(self):
        return f"{self.title} [{self.get_status_display()}] — {self.project.project_name}"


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


class Phase2Plan(models.Model):
    """
    A user-editable item on the Phase 2 Roadmap Gantt chart.
    Plans can be standalone or nested under a parent (e.g., tasks under a month).
    """

    class PlanType(models.TextChoices):
        PROJECT = 'project', 'Project'
        TASK = 'task', 'Task'
        MILESTONE = 'milestone', 'Milestone'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    start_date = models.DateField()
    end_date = models.DateField()
    progress = models.IntegerField(default=0, help_text='0-100')
    plan_type = models.CharField(max_length=16, choices=PlanType.choices, default=PlanType.TASK)
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        related_name='children',
        null=True,
        blank=True,
    )
    dependencies = models.JSONField(default=list, blank=True, help_text='List of plan IDs this depends on')
    order = models.IntegerField(default=0, help_text='Display order on the chart')
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'start_date', 'created_at']
        verbose_name = 'Phase 2 Plan'
        verbose_name_plural = 'Phase 2 Plans'

    def __str__(self):
        return f"{self.name} ({self.start_date} → {self.end_date})"
