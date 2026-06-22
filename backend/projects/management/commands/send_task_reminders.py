from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.utils import timezone
from django.conf import settings
from projects.models import Task


class Command(BaseCommand):
    help = "Send email reminders for overdue tasks to responsible team members."

    def handle(self, *args, **options):
        today = timezone.now().date()

        overdue = Task.objects.filter(
            due_date__lt=today,
            reminder_sent=False,
            assigned_to__isnull=False,
        ).exclude(status='DONE').select_related(
            'assigned_to', 'milestone', 'milestone__project'
        )

        if not overdue.exists():
            self.stdout.write("No overdue tasks found.")
            return

        sent = 0
        for task in overdue:
            user = task.assigned_to
            if not user.email:
                continue

            project_name = task.milestone.project.project_name
            days_overdue = (today - task.due_date).days

            subject = f"[Uno Circle] Overdue Task: {task.title}"
            body = (
                f"Hi {user.first_name or user.username},\n\n"
                f"The following task is {days_overdue} day(s) overdue:\n\n"
                f"  Project   : {project_name}\n"
                f"  Milestone : {task.milestone.phase_name}\n"
                f"  Task      : {task.title}\n"
                f"  Due Date  : {task.due_date}\n"
                f"  Status    : {task.get_status_display()}\n\n"
                f"Please update the task status or reach out to your project manager.\n\n"
                f"— Uno Circle"
            )

            try:
                send_mail(
                    subject=subject,
                    message=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )
                task.reminder_sent = True
                task.save(update_fields=['reminder_sent'])
                sent += 1
                self.stdout.write(f"  Reminded: {user.email} — {task.title}")
            except Exception as e:
                self.stderr.write(f"  Failed to email {user.email}: {e}")

        self.stdout.write(self.style.SUCCESS(f"\nDone. {sent} reminder(s) sent."))
