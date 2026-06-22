"""
Send email reminders for due follow-ups.

Usage:
    python manage.py send_followup_reminders
    python manage.py send_followup_reminders --window 60   # minutes (default 30)

Schedule via Windows Task Scheduler or cron to run every 5–15 minutes.
"""
from datetime import timedelta
from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand
from django.utils import timezone

from leads.models import FollowUp


class Command(BaseCommand):
    help = 'Send email reminders for upcoming follow-ups within a time window.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--window',
            type=int,
            default=30,
            help='Look-ahead window in minutes (default 30).',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be sent without sending or marking.',
        )

    def handle(self, *args, **opts):
        window = timedelta(minutes=opts['window'])
        now = timezone.now()
        upper = now + window

        due = FollowUp.objects.filter(
            completed=False,
            reminder_sent=False,
            scheduled_date__gte=now - timedelta(hours=2),
            scheduled_date__lte=upper,
        ).select_related('lead', 'lead__assigned_to__user')

        sent = 0
        skipped = 0
        for fu in due:
            recipient = self._recipient_for(fu)
            if not recipient:
                self.stdout.write(self.style.WARNING(
                    f"[skip] FollowUp {fu.id}: no recipient (lead {fu.lead.name})"
                ))
                skipped += 1
                continue

            subject = f"Follow-up due: {fu.lead.name}"
            body = self._compose_body(fu)

            if opts['dry_run']:
                self.stdout.write(f"[dry-run] would email {recipient}: {subject}")
                continue

            try:
                send_mail(
                    subject=subject,
                    message=body,
                    from_email=settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER or 'noreply@unosuite.in',
                    recipient_list=[recipient],
                    fail_silently=False,
                )
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"[fail] FollowUp {fu.id}: {e}"))
                continue

            fu.reminder_sent = True
            fu.reminder_sent_at = timezone.now()
            fu.save(update_fields=['reminder_sent', 'reminder_sent_at'])
            sent += 1
            self.stdout.write(self.style.SUCCESS(f"[sent] {recipient} ← {fu.lead.name}"))

        self.stdout.write(self.style.SUCCESS(
            f"Done. Sent: {sent}, Skipped: {skipped}, Total found: {due.count()}"
        ))

    @staticmethod
    def _recipient_for(fu):
        # Prefer assignee's email; fall back to lead's email; finally creator.
        assignee = fu.lead.assigned_to
        if assignee and assignee.user.email:
            return assignee.user.email
        if fu.lead.email:
            return fu.lead.email
        if fu.created_by and fu.created_by.email:
            return fu.created_by.email
        return None

    @staticmethod
    def _compose_body(fu):
        lead = fu.lead
        when = timezone.localtime(fu.scheduled_date).strftime('%d %b %Y, %I:%M %p')
        lines = [
            f"Reminder: follow-up scheduled with {lead.name}.",
            f"When: {when}",
            f"Phone: {lead.phone}",
        ]
        if lead.email:
            lines.append(f"Email: {lead.email}")
        if fu.note:
            lines.append("")
            lines.append(f"Note: {fu.note}")
        lines.append("")
        lines.append("— Uno Circle CRM")
        return "\n".join(lines)
