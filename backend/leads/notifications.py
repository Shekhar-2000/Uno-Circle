from .models import Notification
from django.contrib.auth import get_user_model

User = get_user_model()


def notify(user, title, message):
    Notification.objects.create(user=user, title=title, message=message)


def notify_managers(title, message):
    manager_users = User.objects.filter(team_profile__role='MANAGER')
    for u in manager_users:
        Notification.objects.create(user=u, title=title, message=message)
