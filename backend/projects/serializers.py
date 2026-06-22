from rest_framework import serializers
from .models import Project, ProjectPhase, Document, PaymentMilestone, Task, DailyUpdate, DailyPhoto, InspectionItem, Phase2Plan


class Phase2PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Phase2Plan
        fields = [
            'id', 'name', 'start_date', 'end_date', 'progress',
            'plan_type', 'parent', 'dependencies', 'order',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, data):
        start = data.get('start_date') or (self.instance.start_date if self.instance else None)
        end = data.get('end_date') or (self.instance.end_date if self.instance else None)
        if start and end and end < start:
            raise serializers.ValidationError({'end_date': 'End date must be on or after start date.'})
        progress = data.get('progress')
        if progress is not None and (progress < 0 or progress > 100):
            raise serializers.ValidationError({'progress': 'Progress must be between 0 and 100.'})
        return data


class TaskSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    assigned_to_name = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)
    milestone_name = serializers.CharField(source='milestone.phase_name', read_only=True)
    project_id = serializers.UUIDField(source='milestone.project.id', read_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'milestone', 'milestone_name', 'project_id',
            'title', 'description',
            'assigned_to', 'assigned_to_name',
            'status', 'status_display',
            'due_date', 'is_overdue',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            return obj.assigned_to.get_full_name() or obj.assigned_to.username
        return None


class DailyPhotoSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = DailyPhoto
        fields = ['id', 'image', 'image_url', 'caption', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at']

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url if obj.image else None


class DailyUpdateSerializer(serializers.ModelSerializer):
    engineer_name = serializers.SerializerMethodField()
    photos = DailyPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = DailyUpdate
        fields = [
            'id', 'project', 'date',
            'engineer', 'engineer_name',
            'worker_count', 'work_done', 'issues',
            'photos', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_engineer_name(self, obj):
        if obj.engineer:
            return obj.engineer.get_full_name() or obj.engineer.username
        return None


class ProjectPhaseSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    tasks = TaskSerializer(many=True, read_only=True)
    is_delayed = serializers.BooleanField(read_only=True)
    task_counts = serializers.SerializerMethodField()

    class Meta:
        model = ProjectPhase
        fields = [
            'id', 'phase_name', 'order', 'status', 'status_display',
            'planned_start', 'planned_end', 'actual_start', 'actual_end',
            'completion_percentage', 'is_delayed',
            'notes', 'tasks', 'task_counts',
        ]
        read_only_fields = ['id']

    def get_task_counts(self, obj):
        tasks = obj.tasks.all()
        return {
            'total': tasks.count(),
            'todo': tasks.filter(status='TODO').count(),
            'in_progress': tasks.filter(status='IN_PROGRESS').count(),
            'blocked': tasks.filter(status='BLOCKED').count(),
            'done': tasks.filter(status='DONE').count(),
        }


class DocumentSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    uploaded_by_name = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            'id', 'title', 'category', 'category_display',
            'file', 'file_url', 'uploaded_by', 'uploaded_by_name',
            'is_visible_to_client', 'uploaded_at',
        ]
        read_only_fields = ['id', 'uploaded_by', 'uploaded_at']

    def get_uploaded_by_name(self, obj):
        if obj.uploaded_by:
            return obj.uploaded_by.get_full_name() or obj.uploaded_by.username
        return None

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url if obj.file else None


class PaymentMilestoneSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = PaymentMilestone
        fields = [
            'id', 'title', 'amount', 'due_date',
            'status', 'status_display',
            'paid_date', 'payment_reference', 'order',
        ]
        read_only_fields = ['id']


class InspectionItemSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    checked_by_name = serializers.SerializerMethodField()
    photo_url = serializers.SerializerMethodField()
    phase_name = serializers.CharField(source='phase.phase_name', read_only=True, default=None)

    class Meta:
        model = InspectionItem
        fields = [
            'id', 'project', 'phase', 'phase_name', 'title',
            'category', 'category_display',
            'status', 'status_display',
            'checked_by', 'checked_by_name', 'checked_at',
            'notes', 'photo', 'photo_url', 'order', 'created_at',
        ]
        read_only_fields = ['id', 'checked_by', 'checked_at', 'created_at']

    def get_checked_by_name(self, obj):
        if obj.checked_by:
            return obj.checked_by.get_full_name() or obj.checked_by.username
        return None

    def get_photo_url(self, obj):
        request = self.context.get('request')
        if obj.photo and request:
            return request.build_absolute_uri(obj.photo.url)
        return obj.photo.url if obj.photo else None


class ProjectSerializer(serializers.ModelSerializer):
    """Full project serializer for admin views."""
    current_phase_display = serializers.CharField(source='get_current_phase_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    lead_name = serializers.CharField(source='lead.name', read_only=True)
    lead_id = serializers.UUIDField(source='lead.id', read_only=True)
    client_username = serializers.CharField(source='client_user.username', read_only=True, default=None)
    phases = ProjectPhaseSerializer(many=True, read_only=True)
    milestones = PaymentMilestoneSerializer(many=True, read_only=True)
    document_count = serializers.SerializerMethodField()
    total_paid = serializers.SerializerMethodField()
    overall_completion = serializers.SerializerMethodField()
    delayed_milestones = serializers.SerializerMethodField()
    timeline_range = serializers.SerializerMethodField()
    invitation_token = serializers.UUIDField(source='invitation.token', read_only=True, default=None)
    invitation_used = serializers.BooleanField(source='invitation.is_used', read_only=True, default=False)

    class Meta:
        model = Project
        fields = [
            'id', 'lead', 'lead_id', 'lead_name',
            'client_user', 'client_username',
            'project_name', 'project_type', 'address', 'total_value',
            'current_phase', 'current_phase_display',
            'status', 'status_display',
            'portal_slug', 'start_date', 'expected_completion',
            'phases', 'milestones', 'document_count', 'total_paid',
            'overall_completion', 'delayed_milestones', 'timeline_range',
            'invitation_token', 'invitation_used',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'portal_slug', 'created_at', 'updated_at']

    def get_document_count(self, obj):
        return obj.documents.count()

    def get_total_paid(self, obj):
        from django.db.models import Sum
        paid = obj.milestones.filter(status='PAID').aggregate(total=Sum('amount'))['total']
        return float(paid) if paid else 0

    def get_overall_completion(self, obj):
        phases = obj.phases.all()
        if not phases:
            return 0
        return round(sum(p.completion_percentage for p in phases) / len(phases))

    def get_delayed_milestones(self, obj):
        from django.utils import timezone
        today = timezone.now().date()
        return obj.phases.filter(
            planned_end__lt=today
        ).exclude(status='COMPLETED').count()

    def get_timeline_range(self, obj):
        phases = [p for p in obj.phases.all() if p.planned_start and p.planned_end]
        if not phases:
            return None
        return {
            'start': min(p.planned_start for p in phases).isoformat(),
            'end': max(p.planned_end for p in phases).isoformat(),
        }


class ProjectClientSerializer(serializers.ModelSerializer):
    """Limited serializer for client portal — no internal details."""
    current_phase_display = serializers.CharField(source='get_current_phase_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    phases = ProjectPhaseSerializer(many=True, read_only=True)
    total_paid = serializers.SerializerMethodField()
    total_pending = serializers.SerializerMethodField()
    assigned_team = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'project_name', 'project_type',
            'current_phase', 'current_phase_display',
            'status', 'status_display',
            'start_date', 'expected_completion',
            'total_value', 'total_paid', 'total_pending',
            'phases', 'assigned_team',
            'created_at',
        ]

    def get_total_paid(self, obj):
        from django.db.models import Sum
        paid = obj.milestones.filter(status='PAID').aggregate(total=Sum('amount'))['total']
        return float(paid) if paid else 0

    def get_total_pending(self, obj):
        from django.db.models import Sum
        pending = obj.milestones.exclude(status='PAID').aggregate(total=Sum('amount'))['total']
        return float(pending) if pending else 0

    def get_assigned_team(self, obj):
        if obj.lead and obj.lead.assigned_to:
            member = obj.lead.assigned_to
            return {
                'name': member.user.get_full_name() or member.user.username,
                'role': member.get_role_display(),
                'phone': member.phone,
            }
        return None
