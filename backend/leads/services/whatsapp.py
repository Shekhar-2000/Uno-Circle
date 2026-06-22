"""
WhatsApp Cloud API Service — Uno Circle CRM
Sends template messages via Meta's WhatsApp Business Cloud API.
"""
import re
import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

GRAPH_API_BASE = 'https://graph.facebook.com'


def _normalize_phone(phone: str) -> str:
    """
    Normalizes an Indian phone number to E.164 format (e.g., 919876543210).
    Handles: +91 98765 43210, 098765-43210, 9876543210, etc.
    """
    digits = re.sub(r'\D', '', phone)

    # Remove leading 0 (trunk prefix)
    if digits.startswith('0'):
        digits = digits[1:]

    # Add country code if missing
    if len(digits) == 10:
        digits = '91' + digits
    elif digits.startswith('91') and len(digits) == 12:
        pass  # already correct
    elif digits.startswith('091'):
        digits = digits[1:]  # remove leading 0 from 091...

    return digits


def send_whatsapp_template(
    phone: str,
    template_name: str,
    language_code: str = 'en',
    body_parameters: list[dict] | None = None,
) -> bool:
    """
    Sends a WhatsApp template message via Meta Graph API.

    Args:
        phone: Recipient phone number (any format)
        template_name: Approved template name in WhatsApp Manager
        language_code: Template language code
        body_parameters: List of parameter dicts for template body variables

    Returns:
        True if the message was sent successfully.
    """
    token = settings.WHATSAPP_API_TOKEN
    phone_id = settings.WHATSAPP_PHONE_NUMBER_ID
    api_version = getattr(settings, 'WHATSAPP_API_VERSION', 'v21.0')

    if not token or not phone_id:
        logger.warning(
            "[WhatsApp] API credentials not configured. "
            "Set WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID in .env"
        )
        return False

    normalized_phone = _normalize_phone(phone)
    url = f"{GRAPH_API_BASE}/{api_version}/{phone_id}/messages"

    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json',
    }

    template_payload = {
        'name': template_name,
        'language': {'code': language_code},
    }

    # Add body parameters if template has variables
    if body_parameters:
        template_payload['components'] = [
            {
                'type': 'body',
                'parameters': body_parameters,
            }
        ]

    payload = {
        'messaging_product': 'whatsapp',
        'to': normalized_phone,
        'type': 'template',
        'template': template_payload,
    }

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=15)

        if response.status_code == 200:
            data = response.json()
            msg_id = data.get('messages', [{}])[0].get('id', 'unknown')
            logger.info(
                f"[WhatsApp] Template '{template_name}' sent to {normalized_phone} "
                f"(msg_id: {msg_id})"
            )
            return True
        else:
            logger.error(
                f"[WhatsApp] API error {response.status_code}: {response.text}"
            )
            return False

    except requests.RequestException as e:
        logger.error(f"[WhatsApp] Request failed: {e}")
        return False


def send_value_drop_whatsapp(lead) -> bool:
    """
    Sends the Value Drop welcome message via WhatsApp template.
    Uses the template configured in WHATSAPP_VALUE_DROP_TEMPLATE.
    """
    if not lead.phone:
        return False

    template_name = getattr(
        settings, 'WHATSAPP_VALUE_DROP_TEMPLATE', 'studio_uno_welcome'
    )

    # Template body parameters — adjust based on your approved template
    # Assumes template has {{1}} = lead name
    body_params = [
        {'type': 'text', 'text': lead.name},
    ]

    return send_whatsapp_template(
        phone=lead.phone,
        template_name=template_name,
        body_parameters=body_params,
    )


def send_followup_whatsapp(lead) -> bool:
    """
    Sends a follow-up message via WhatsApp template.
    Uses the template configured in WHATSAPP_FOLLOWUP_TEMPLATE.
    """
    if not lead.phone:
        return False

    template_name = getattr(
        settings, 'WHATSAPP_FOLLOWUP_TEMPLATE', 'studio_uno_followup'
    )

    # Template body parameters — adjust based on your approved template
    # Assumes template has {{1}} = lead name
    body_params = [
        {'type': 'text', 'text': lead.name},
    ]

    return send_whatsapp_template(
        phone=lead.phone,
        template_name=template_name,
        body_parameters=body_params,
    )
