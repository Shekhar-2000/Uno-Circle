from rest_framework import serializers
from .models import Project, ProjectPhase, Document, PaymentMilestone


class ProjectPhaseSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = ProjectPhase
        fields = [
            'id', 'phase_name', 'order', 'status', 'status_display',
            'start_date', 'end_date', 'notes',
        ]
        read_only_fields = ['id']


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
            'invitation_token', 'invitation_used',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'portal_slug', 'created_at', 'updated_at']

    def get_document_count(self, obj):
        return obj.documents.count()

    def get_total_paid(self, obj):
        paid = obj.milestones.filter(status='PAID').aggregate(
            total=serializers.models.Sum('amount')
        )['total']
        return float(paid) if paid else 0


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
