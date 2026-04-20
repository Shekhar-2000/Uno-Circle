from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Lead
from projects.services.deal_handshake import handle_deal_won

@receiver(post_save, sender=Lead)
def trigger_deal_handshake(sender, instance, created, **kwargs):
    """
    Monitor Lead status changes.
    Trigger project creation when status becomes CONTRACT_SIGNED or DEPOSIT_RECEIVED.
    """
    handshake_statuses = ['CONTRACT_SIGNED', 'DEPOSIT_RECEIVED', 'WON']
    
    if instance.status in handshake_statuses:
        # handle_deal_won is idempotent (checks if project already exists)
        handle_deal_won(instance)
