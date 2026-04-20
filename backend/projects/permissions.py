from rest_framework import permissions


class IsClientOfProject(permissions.BasePermission):
    """
    Custom permission: allows access only if the authenticated user
    is the client_user of the project being accessed.
    """

    def has_object_permission(self, request, view, obj):
        # obj can be a Project or a related object with a .project FK
        project = getattr(obj, 'project', obj)
        return project.client_user == request.user
