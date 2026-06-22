from django.contrib import admin
from django.utils.html import format_html
from .models import Project, ProjectPhase, Document, PaymentMilestone, PortalInvitation, Task, DailyUpdate, DailyPhoto, InspectionItem


# ─── Inlines ──────────────────────────────────────────────────────────────────

class ProjectPhaseInline(admin.TabularInline):
    model = ProjectPhase
    extra = 0
    fields = ['phase_name', 'order', 'status', 'start_date', 'end_date', 'notes']


class DocumentInline(admin.TabularInline):
    model = Document
    extra = 0
    fields = ['title', 'category', 'file', 'is_visible_to_client', 'uploaded_at']
    readonly_fields = ['uploaded_at']


class PaymentMilestoneInline(admin.TabularInline):
    model = PaymentMilestone
    extra = 0
    fields = ['title', 'amount', 'due_date', 'status', 'paid_date', 'payment_reference', 'order']


class PortalInvitationInline(admin.StackedInline):
    model = PortalInvitation
    extra = 0
    fields = ['token', 'expires_at', 'is_used', 'created_at']
    readonly_fields = ['token', 'created_at']
    can_delete = False


# ─── Project Admin ────────────────────────────────────────────────────────────

@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = [
        'project_name', 'client_name', 'phase_badge', 'status_badge',
        'invitation_status', 'total_value_display', 'start_date', 'created_at',
    ]
    list_filter = ['status', 'current_phase', 'start_date']
    search_fields = ['project_name', 'lead__name', 'portal_slug']
    readonly_fields = ['id', 'portal_slug', 'created_at', 'updated_at']
    raw_id_fields = ['lead', 'client_user']
    inlines = [ProjectPhaseInline, PaymentMilestoneInline, DocumentInline, PortalInvitationInline]
    date_hierarchy = 'created_at'

    fieldsets = (
        ('Project', {
            'fields': ('id', 'project_name', 'project_type', 'address', 'total_value'),
        }),
        ('Linked Records', {
            'fields': ('lead', 'client_user', 'portal_slug'),
        }),
        ('Progress', {
            'fields': ('current_phase', 'status', 'start_date', 'expected_completion'),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    def client_name(self, obj):
        return obj.lead.name if obj.lead else '—'
    client_name.short_description = 'Client'

    def phase_badge(self, obj):
        colors = {
            'DESIGN': '#8b5cf6',
            'PROCUREMENT': '#f59e0b',
            'EXECUTION': '#3b82f6',
            'HANDOVER': '#10b981',
        }
        color = colors.get(obj.current_phase, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:3px 10px;border-radius:12px;'
            'font-size:11px;font-weight:600;letter-spacing:0.5px;">{}</span>',
            color, obj.get_current_phase_display()
        )
    phase_badge.short_description = 'Phase'

    def status_badge(self, obj):
        colors = {
            'ACTIVE': '#10b981',
            'ON_HOLD': '#f59e0b',
            'COMPLETED': '#3b82f6',
            'CANCELLED': '#ef4444',
        }
        color = colors.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:3px 10px;border-radius:12px;'
            'font-size:11px;font-weight:600;letter-spacing:0.5px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'

    def total_value_display(self, obj):
        return format_html(
            '<strong style="color:#c9a84c;">₹{}</strong>', "{:,.0f}".format(obj.total_value)
        )
    total_value_display.short_description = 'Value'

    def invitation_status(self, obj):
        try:
            invite = obj.invitation
            if invite.is_used:
                return format_html('<span style="color:#10b981;font-weight:600;">{}</span>', '✓ Active')
            if invite.is_expired():
                return format_html('<span style="color:#ef4444;font-weight:600;">{}</span>', '⚠ Expired')
            return format_html('<span style="color:#3b82f6;font-weight:600;">{}</span>', '○ Pending')
        except:
            return format_html('<span style="color:#6b7280;">{}</span>', 'No Invite')
    invitation_status.short_description = 'Portal Signup'


# ─── Document Admin ───────────────────────────────────────────────────────────

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ['title', 'category', 'project', 'is_visible_to_client', 'uploaded_by', 'uploaded_at']
    list_filter = ['category', 'is_visible_to_client']
    search_fields = ['title', 'project__project_name']
    raw_id_fields = ['project', 'uploaded_by']


# ─── Payment Milestone Admin ─────────────────────────────────────────────────

@admin.register(PaymentMilestone)
class PaymentMilestoneAdmin(admin.ModelAdmin):
    list_display = ['title', 'project', 'amount_display', 'due_date', 'status_badge', 'paid_date']
    list_filter = ['status', 'due_date']
    search_fields = ['title', 'project__project_name']
    raw_id_fields = ['project']

    def amount_display(self, obj):
        return format_html('<strong>₹{}</strong>', "{:,.0f}".format(obj.amount))
    amount_display.short_description = 'Amount'

    def status_badge(self, obj):
        colors = {'PENDING': '#f59e0b', 'PAID': '#10b981', 'OVERDUE': '#ef4444'}
        color = colors.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;border-radius:10px;'
            'font-size:11px;font-weight:600;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'


@admin.register(PortalInvitation)
class PortalInvitationAdmin(admin.ModelAdmin):
    list_display = ['project', 'token', 'expires_at', 'is_used', 'is_expired_display', 'created_at']
    list_filter = ['is_used', 'expires_at']
    search_fields = ['project__project_name', 'token']
    readonly_fields = ['token', 'created_at']
    raw_id_fields = ['project']

    def is_expired_display(self, obj):
        return obj.is_expired()
    is_expired_display.boolean = True
    is_expired_display.short_description = 'Expired?'


# ─── Task Admin ───────────────────────────────────────────────────────────────

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'milestone', 'assigned_to', 'status_badge', 'due_date', 'is_overdue_display', 'created_at']
    list_filter = ['status', 'due_date', 'milestone__project']
    search_fields = ['title', 'milestone__phase_name', 'milestone__project__project_name']
    raw_id_fields = ['milestone', 'assigned_to', 'created_by']
    readonly_fields = ['created_at', 'updated_at']

    def status_badge(self, obj):
        colors = {
            'TODO': '#6b7280',
            'IN_PROGRESS': '#3b82f6',
            'BLOCKED': '#ef4444',
            'DONE': '#10b981',
        }
        color = colors.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;border-radius:10px;'
            'font-size:11px;font-weight:600;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'

    def is_overdue_display(self, obj):
        return obj.is_overdue
    is_overdue_display.boolean = True
    is_overdue_display.short_description = 'Overdue?'


# ─── Daily Update Admin ───────────────────────────────────────────────────────

class DailyPhotoInline(admin.TabularInline):
    model = DailyPhoto
    extra = 0
    fields = ['image', 'caption', 'uploaded_at']
    readonly_fields = ['uploaded_at']


@admin.register(DailyUpdate)
class DailyUpdateAdmin(admin.ModelAdmin):
    list_display = ['project', 'date', 'engineer', 'worker_count', 'created_at']
    list_filter = ['date', 'project']
    search_fields = ['project__project_name', 'engineer__username', 'work_done']
    raw_id_fields = ['project', 'engineer']
    readonly_fields = ['created_at']
    inlines = [DailyPhotoInline]


@admin.register(DailyPhoto)
class DailyPhotoAdmin(admin.ModelAdmin):
    list_display = ['update', 'caption', 'uploaded_at']
    raw_id_fields = ['update']
    readonly_fields = ['uploaded_at']


# ─── Inspection Item Admin ────────────────────────────────────────────────────

@admin.register(InspectionItem)
class InspectionItemAdmin(admin.ModelAdmin):
    list_display = ['title', 'project', 'category', 'status_badge', 'checked_by', 'checked_at']
    list_filter = ['status', 'category', 'project']
    search_fields = ['title', 'project__project_name']
    raw_id_fields = ['project', 'phase', 'checked_by']
    readonly_fields = ['created_at', 'checked_at']

    def status_badge(self, obj):
        colors = {
            'PENDING': '#6b7280',
            'PASS': '#10b981',
            'FAIL': '#ef4444',
            'NA': '#9ca3af',
        }
        color = colors.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;border-radius:10px;'
            'font-size:11px;font-weight:600;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'
