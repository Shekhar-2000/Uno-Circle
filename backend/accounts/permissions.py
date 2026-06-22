from rest_framework.permissions import BasePermission


class IsOrgActive(BasePermission):
    """Allow access only when the user's organization trial or subscription is active."""
    message = "Your trial has expired. Please upgrade your plan to continue."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        try:
            return request.user.organization.is_active
        except Exception:
            return False
