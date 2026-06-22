"""
RBAC utilities for Uno Circle CRM views.
Call get_team_role(request) inside any view function to check the user's role.
"""
from rest_framework.response import Response
from rest_framework import status


def get_team_role(request) -> str:
    """
    Returns the team role string for the authenticated user.
    Returns '' for clients or users without a TeamMember profile.
    Possible values: 'MANAGER', 'SALES', 'DESIGN_CONSULTANT', ''
    """
    try:
        return request.user.team_profile.role
    except Exception:
        return ''


def is_manager(request) -> bool:
    """True if user role is MANAGER."""
    return get_team_role(request) == 'MANAGER'


def is_sales(request) -> bool:
    """True if user role is SALES."""
    return get_team_role(request) == 'SALES'


def is_design_consultant(request) -> bool:
    """True if user role is DESIGN_CONSULTANT."""
    return get_team_role(request) == 'DESIGN_CONSULTANT'


def is_internal_staff(request) -> bool:
    """True for any MANAGER, SALES, or DESIGN_CONSULTANT."""
    return get_team_role(request) in ('MANAGER', 'SALES', 'DESIGN_CONSULTANT')


def deny(message: str = 'You do not have permission to perform this action.') -> Response:
    """Return a 403 Forbidden response with the given message."""
    return Response({'detail': message}, status=status.HTTP_403_FORBIDDEN)
