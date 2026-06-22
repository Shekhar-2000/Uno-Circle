"""
Mailer Service — Uno Circle CRM
Sends branded HTML emails with the Value Drop PDF attachment.
"""
import os
import logging
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)

VALUE_DROP_PDF_PATH = os.path.join(
    settings.BASE_DIR, 'media', 'value_drop', 'studio_uno_2026_interiors.pdf'
)


def send_value_drop_email(lead) -> bool:
    """
    Sends the Value Drop welcome email to a new lead.
    Attaches the 2026 Interior Designs PDF if it exists.
    """
    if not lead.email:
        return False

    subject = f"Welcome to Uno Circle — Your Exclusive 2026 Interior Designs Guide"

    # Build HTML body
    context = {
        'lead_name': lead.name,
        'project_type': lead.get_project_type_display(),
        'budget': lead.get_budget_display(),
        'studio_name': settings.STUDIO_NAME,
        'studio_website': settings.STUDIO_WEBSITE,
        'studio_portfolio': settings.STUDIO_PORTFOLIO,
        'studio_email': settings.STUDIO_EMAIL,
    }

    html_body = _build_email_html(context)
    text_body = _build_email_text(context)

    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_body,
            from_email=f"{settings.STUDIO_NAME} <{settings.DEFAULT_FROM_EMAIL}>",
            to=[lead.email],
            reply_to=[settings.STUDIO_EMAIL] if settings.STUDIO_EMAIL else [],
        )
        email.attach_alternative(html_body, "text/html")

        # Attach PDF if it exists
        if os.path.exists(VALUE_DROP_PDF_PATH):
            with open(VALUE_DROP_PDF_PATH, 'rb') as pdf_file:
                email.attach(
                    'Uno_Suite_2026_Interior_Designs.pdf',
                    pdf_file.read(),
                    'application/pdf'
                )
        else:
            logger.warning(
                "[Mailer] Value Drop PDF not found at expected path. "
                "Sending email without attachment. "
                f"Add your PDF to: {VALUE_DROP_PDF_PATH}"
            )

        email.send()
        return True

    except Exception as e:
        logger.error(f"[Mailer] Failed to send email to {lead.email}: {e}")
        return False


def _build_email_html(ctx: dict) -> str:
    """Returns a fully self-contained HTML email string."""
    return f"""
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Welcome to {ctx['studio_name']}</title>
</head>
<body style="margin:0;padding:0;background-color:#111111;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#111111;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#1a1a1a;border-radius:12px;overflow:hidden;border:1px solid #2a2a2a;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1a1a1a 0%,#2a2218 100%);padding:40px;text-align:center;border-bottom:1px solid #c9a84c33;">
              <h1 style="margin:0;font-size:28px;font-weight:300;color:#c9a84c;letter-spacing:8px;text-transform:uppercase;">
                {ctx['studio_name'].upper()}
              </h1>
              <p style="margin:8px 0 0;font-size:11px;color:#888;letter-spacing:4px;text-transform:uppercase;">
                Premium Real Estate
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:48px 40px;">
              <p style="margin:0 0 8px;font-size:13px;color:#c9a84c;letter-spacing:2px;text-transform:uppercase;">
                Welcome
              </p>
              <h2 style="margin:0 0 24px;font-size:26px;font-weight:400;color:#f5f5f5;line-height:1.3;">
                Hello, {ctx['lead_name']}
              </h2>
              <p style="margin:0 0 20px;font-size:15px;color:#aaa;line-height:1.7;">
                Thank you for your interest in {ctx['studio_name']}. We've received your enquiry
                for a <strong style="color:#e0e0e0;">{ctx['project_type']}</strong> project
                within a budget of <strong style="color:#e0e0e0;">{ctx['budget']}</strong>.
              </p>
              <p style="margin:0 0 32px;font-size:15px;color:#aaa;line-height:1.7;">
                As a first step, we're sharing our exclusive <strong style="color:#c9a84c;">2026 Interior Design Lookbook</strong> —
                curated from our most premium projects this year. We believe great spaces begin with great vision.
              </p>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                <tr>
                  <td style="background:linear-gradient(135deg,#c9a84c,#a8883c);border-radius:6px;padding:0;">
                    <a href="{ctx['studio_portfolio']}" style="display:block;padding:16px 40px;font-size:13px;font-weight:600;color:#111;text-decoration:none;letter-spacing:2px;text-transform:uppercase;">
                      Explore Our Portfolio →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:13px;color:#666;line-height:1.6;">
                Our team will be in touch shortly to understand your vision and discuss
                how we can bring it to life. Feel free to reply to this email anytime.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#141414;padding:24px 40px;border-top:1px solid #2a2a2a;text-align:center;">
              <p style="margin:0 0 8px;font-size:12px;color:#555;">
                {ctx['studio_name']} &nbsp;|&nbsp; <a href="{ctx['studio_website']}" style="color:#c9a84c;text-decoration:none;">{ctx['studio_website']}</a>
              </p>
              <p style="margin:0;font-size:11px;color:#444;">
                You're receiving this because you submitted a form on our website or platform.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""


def _build_email_text(ctx: dict) -> str:
    return f"""Welcome to {ctx['studio_name']}

Hello {ctx['lead_name']},

Thank you for your interest in {ctx['studio_name']}. We've received your enquiry for a {ctx['project_type']} project within a budget of {ctx['budget']}.

We're sharing our exclusive 2026 Interior Design Lookbook as an attachment — curated from our most premium projects this year.

Our team will be in touch shortly. In the meantime, explore our portfolio at {ctx['studio_portfolio']}.

Warm regards,
The {ctx['studio_name']} Team
{ctx['studio_email']}
"""
