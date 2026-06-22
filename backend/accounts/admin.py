from django.contrib import admin
from .models import Organization


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'plan', 'owner', 'trial_ends_at', 'created_at')
    list_filter = ('plan',)
    search_fields = ('name', 'owner__email', 'phone')
    readonly_fields = ('created_at',)
