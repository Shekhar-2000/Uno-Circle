from rest_framework import serializers
from .models import Lead, TeamMember, FollowUp, Remark, InventoryUnit, BookingDetails, AuditLog, Notification, ChatMessage


# ─── Team Member ──────────────────────────────────────────────────────────────

class TeamMemberSerializer(serializers.ModelSerializer):
    """Serializer for team member display."""
    name = serializers.SerializerMethodField()
    username = serializers.CharField(source='user.username', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = TeamMember
        fields = ['id', 'name', 'username', 'role', 'role_display', 'phone', 'is_active']

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.user.username


# ─── Follow-Up ────────────────────────────────────────────────────────────────

class FollowUpSerializer(serializers.ModelSerializer):
    """Full follow-up serializer for read operations."""
    created_by_name = serializers.SerializerMethodField()
    task_type_display = serializers.CharField(source='get_task_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = FollowUp
        fields = [
            'id', 'lead', 'scheduled_date', 'note',
            'task_type', 'task_type_display', 'status', 'status_display',
            'completed', 'completed_at',
            'created_by', 'created_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'completed_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.username
        return None


class FollowUpCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating follow-ups."""

    class Meta:
        model = FollowUp
        fields = ['scheduled_date', 'note', 'task_type', 'status']


# ─── Lead ─────────────────────────────────────────────────────────────────────

class LeadSerializer(serializers.ModelSerializer):
    """Full serializer — used by admin/dashboard."""
    budget_display = serializers.CharField(source='get_budget_display', read_only=True)
    project_type_display = serializers.CharField(source='get_project_type_display', read_only=True)
    property_category_display = serializers.CharField(source='get_property_category_display', read_only=True)
    lead_source_display = serializers.CharField(source='get_lead_source_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    value_drop_channel_display = serializers.CharField(source='get_value_drop_channel_display', read_only=True)
    assigned_to_name = serializers.SerializerMethodField()
    followup_count = serializers.SerializerMethodField()

    class Meta:
        model = Lead
        fields = '__all__'
        read_only_fields = [
            'id', 'value_drop_sent', 'value_drop_sent_at',
            'value_drop_channel', 'created_at', 'updated_at',
            'last_whatsapp_followup',
        ]

    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            return obj.assigned_to.user.get_full_name() or obj.assigned_to.user.username
        return None

    def get_followup_count(self, obj):
        return obj.followups.filter(completed=False).count()


class LeadCreateSerializer(serializers.ModelSerializer):
    """Minimal serializer — used for public form submissions."""

    class Meta:
        model = Lead
        fields = [
            'name', 'email', 'phone',
            'budget', 'project_type', 'property_category', 'lead_source',
            'notes',
        ]

    def validate_phone(self, value):
        cleaned = ''.join(filter(str.isdigit, value))
        if len(cleaned) < 10:
            raise serializers.ValidationError("Please provide a valid phone number.")
        return value

    def validate(self, attrs):
        if not attrs.get('email') and not attrs.get('phone'):
            raise serializers.ValidationError(
                "At least one contact method (email or phone) is required."
            )
        return attrs


class LeadUpdateSerializer(serializers.ModelSerializer):
    """Serializer for status/notes/assignment updates from the dashboard."""

    class Meta:
        model = Lead
        fields = ['status', 'notes', 'assigned_to']


class LeadWebhookSerializer(serializers.ModelSerializer):
    """
    Flexible webhook serializer — accepts leads from Meta Ads,
    WhatsApp, or other external platforms.
    """
    # Allow flexible field names from external sources
    full_name = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = Lead
        fields = [
            'name', 'full_name', 'email', 'phone',
            'budget', 'project_type', 'property_category', 'lead_source', 'notes',
        ]

    def validate(self, attrs):
        # Normalize 'full_name' → 'name' for Meta Ads compatibility
        if not attrs.get('name') and attrs.get('full_name'):
            attrs['name'] = attrs.pop('full_name')
        elif attrs.get('full_name'):
            attrs.pop('full_name')
        return attrs


# ─── New Models ───────────────────────────────────────────────────────────────

class RemarkSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Remark
        fields = ['id', 'lead', 'text', 'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['id', 'created_by', 'created_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.username
        return None

class InventoryUnitSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    unit_type_display = serializers.CharField(source='get_unit_type_display', read_only=True)

    class Meta:
        model = InventoryUnit
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

class BookingDetailsSerializer(serializers.ModelSerializer):
    payment_mode_display = serializers.CharField(source='get_payment_mode_display', read_only=True)
    payment_status_display = serializers.CharField(source='get_payment_status_display', read_only=True)

    class Meta:
        model = BookingDetails
        fields = '__all__'
        read_only_fields = ['id', 'created_at']

class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = ['id', 'user', 'user_name', 'action', 'entity_id', 'entity_name', 'details', 'timestamp']
        read_only_fields = ['id', 'timestamp']

    def get_user_name(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.username
        return 'System'

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['id', 'created_at']

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    receiver_name = serializers.SerializerMethodField()

    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'sender_name', 'receiver', 'receiver_name', 'text', 'task', 'is_read', 'timestamp']
        read_only_fields = ['id', 'timestamp']

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.username

    def get_receiver_name(self, obj):
        if obj.receiver:
            return obj.receiver.get_full_name() or obj.receiver.username
        return None
