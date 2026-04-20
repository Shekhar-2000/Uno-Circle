from django.contrib import admin
from django.utils.html import format_html
from django.utils import timezone
from .models import Lead, TeamMember, FollowUp
from .services.value_drop import trigger_value_drop


# ─── Team Member Admin ────────────────────────────────────────────────────────

@admin.register(TeamMember)
class TeamMemberAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'role', 'phone', 'is_active', 'lead_count', 'created_at']
    list_filter = ['role', 'is_active']
    search_fields = ['user__first_name', 'user__last_name', 'user__username', 'phone']
    raw_id_fields = ['user']

    def lead_count(self, obj):
        count = obj.leads.count()
        return format_html(
            '<strong style="color:#c9a84c;">{}</strong>', count
        )
    lead_count.short_description = 'Active Leads'


# ─── Follow-Up Admin ──────────────────────────────────────────────────────────

@admin.register(FollowUp)
class FollowUpAdmin(admin.ModelAdmin):
    list_display = ['lead', 'scheduled_date', 'status_icon', 'note_preview', 'created_by', 'created_at']
    list_filter = ['completed', 'scheduled_date']
    search_fields = ['lead__name', 'note']
    raw_id_fields = ['lead', 'created_by']
    readonly_fields = ['completed_at', 'created_at']
    actions = ['mark_completed']

    def status_icon(self, obj):
        if obj.completed:
            return format_html('<span style="color:#10b981;font-weight:600;">✓ Done</span>')
        if obj.scheduled_date < timezone.now():
            return format_html('<span style="color:#ef4444;font-weight:600;">⚠ Overdue</span>')
        return format_html('<span style="color:#3b82f6;font-weight:600;">○ Pending</span>')
    status_icon.short_description = 'Status'

    def note_preview(self, obj):
        return obj.note[:60] + '...' if len(obj.note) > 60 else obj.note
    note_preview.short_description = 'Note'

    @admin.action(description='Mark selected follow-ups as completed')
    def mark_completed(self, request, queryset):
        queryset.update(completed=True, completed_at=timezone.now())


# ─── Lead Admin ───────────────────────────────────────────────────────────────

@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'phone', 'email', 'project_type',
        'budget', 'lead_source', 'status_badge',
        'assigned_to', 'value_drop_badge', 'created_at',
    ]
    list_filter = [
        'status', 'project_type', 'lead_source',
        'assigned_to', 'value_drop_sent', 'value_drop_channel',
        'created_at',
    ]
    search_fields = ['name', 'email', 'phone']
    readonly_fields = [
        'id', 'value_drop_sent', 'value_drop_sent_at',
        'value_drop_channel', 'created_at', 'updated_at',
    ]
    ordering = ['-created_at']
    date_hierarchy = 'created_at'
    raw_id_fields = ['assigned_to']
    actions = ['send_value_drop_action', 'mark_as_contacted', 'mark_as_qualified', 'mark_as_lost']

    fieldsets = (
        ('Contact Information', {
            'fields': ('id', 'name', 'email', 'phone'),
        }),
        ('Lead Details', {
            'fields': ('budget', 'project_type', 'lead_source', 'status'),
        }),
        ('Assignment', {
            'fields': ('assigned_to',),
        }),
        ('Automation', {
            'fields': ('value_drop_sent', 'value_drop_sent_at', 'value_drop_channel'),
            'classes': ('collapse',),
        }),
        ('Notes', {
            'fields': ('notes',),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    def status_badge(self, obj):
        colors = {
            'NEW': '#3b82f6',
            'CONTACTED': '#f59e0b',
            'QUALIFIED': '#8b5cf6',
            'PROPOSAL_SENT': '#06b6d4',
            'WON': '#10b981',
            'LOST': '#ef4444',
        }
        color = colors.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:#fff;padding:3px 10px;border-radius:12px;'
            'font-size:11px;font-weight:600;letter-spacing:0.5px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'
    status_badge.admin_order_field = 'status'

    def value_drop_badge(self, obj):
        if obj.value_drop_sent:
            channel = obj.get_value_drop_channel_display()
            return format_html(
                '<span style="color:#10b981;font-weight:600;">✓ {}</span>',
                channel
            )
        return format_html(
            '<span style="color:#6b7280;">Pending</span>'
        )
    value_drop_badge.short_description = 'Value Drop'

    @admin.action(description='📧 Send Value Drop to selected leads')
    def send_value_drop_action(self, request, queryset):
        sent_count = 0
        for lead in queryset:
            if trigger_value_drop(lead):
                sent_count += 1
        self.message_user(
            request,
            f"Value Drop sent to {sent_count} of {queryset.count()} selected leads.",
        )

    @admin.action(description='Mark as Contacted')
    def mark_as_contacted(self, request, queryset):
        queryset.update(status=Lead.Status.CONTACTED)

    @admin.action(description='Mark as Qualified')
    def mark_as_qualified(self, request, queryset):
        queryset.update(status=Lead.Status.QUALIFIED)

    @admin.action(description='Mark as Lost')
    def mark_as_lost(self, request, queryset):
        queryset.update(status=Lead.Status.LOST)
