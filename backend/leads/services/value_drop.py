"""
Value Drop Service — Uno Circle CRM
Automatically sends the welcome PDF + email and/or WhatsApp message on lead creation.
"""
import logging
from django.utils import timezone
from .mailer import send_value_drop_email
from .whatsapp import send_value_drop_whatsapp

logger = logging.getLogger(__name__)


def trigger_value_drop(lead) -> bool:
    """
    Orchestrates the Value Drop for a new lead.
    Sends via email and/or WhatsApp depending on available contact info.

    Returns True if at least one channel was successfully used.
    """
    email_sent = False
    whatsapp_sent = False

    # ── Email Channel ─────────────────────────────────────────────────────
    if lead.email:
        try:
            email_sent = send_value_drop_email(lead)
            if email_sent:
                logger.info(f"[ValueDrop] Email sent to {lead.email} for lead {lead.id}")
        except Exception as e:
            logger.error(f"[ValueDrop] Email failed for lead {lead.id}: {e}")

    # ── WhatsApp Channel ──────────────────────────────────────────────────
    if lead.phone:
        try:
            whatsapp_sent = send_value_drop_whatsapp(lead)
            if whatsapp_sent:
                logger.info(f"[ValueDrop] WhatsApp sent to {lead.phone} for lead {lead.id}")
        except Exception as e:
            logger.error(f"[ValueDrop] WhatsApp failed for lead {lead.id}: {e}")

    # ── Determine channel used ────────────────────────────────────────────
    success = email_sent or whatsapp_sent

    if success:
        if email_sent and whatsapp_sent:
            channel = 'BOTH'
        elif email_sent:
            channel = 'EMAIL'
        else:
            channel = 'WHATSAPP'

        lead.value_drop_sent = True
        lead.value_drop_sent_at = timezone.now()
        lead.value_drop_channel = channel
        lead.save(update_fields=['value_drop_sent', 'value_drop_sent_at', 'value_drop_channel'])
    else:
        if not lead.email and not lead.phone:
            logger.warning(
                f"[ValueDrop] No contact method for lead {lead.id} ({lead.name}). "
                "Cannot send Value Drop."
            )

    return success
