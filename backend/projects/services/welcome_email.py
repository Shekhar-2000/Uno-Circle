"""
Welcome Home Email — Uno Circle CRM
Sends branded credentials email when a lead converts to a client project.
"""
import logging
from django.core.mail import EmailMultiAlternatives
from django.conf import settings

logger = logging.getLogger(__name__)


def send_portal_invitation_email(lead, project, invitation) -> bool:
    """
    Sends the "Portal Invitation" email to the new client with:
    - Signup/Activation link
    - "What to Expect" guide
    - Project overview
    """
    if not lead.email:
        logger.warning(f"[PortalInvite] No email for lead {lead.id}. Skipping email.")
        return False

    # Frontend URLs
    frontend_base = getattr(settings, 'CORS_ALLOWED_ORIGINS', ['http://localhost:3000'])[0]
    signup_url = f"{frontend_base}/signup?token={invitation.token}"
    
    studio_name = settings.STUDIO_NAME
    studio_website = settings.STUDIO_WEBSITE
    studio_portfolio = settings.STUDIO_PORTFOLIO
    studio_email = settings.STUDIO_EMAIL

    subject = f"Activate Your {studio_name} Project Portal — {lead.name}"

    html_body = f"""
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Welcome to {studio_name}</title>
</head>
<body style="margin:0;padding:0;background-color:#f9f9f9;font-family:'Inter', -apple-system, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;padding:60px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:2px;overflow:hidden;border:1px solid #eeeeee;box-shadow:0 10px 30px rgba(0,0,0,0.02);">

          <!-- Header -->
          <tr>
            <td style="padding:48px 40px;text-align:center;border-bottom:1px solid #f0f0f0;">
              <h1 style="margin:0;font-size:24px;font-weight:600;color:#333333;letter-spacing:6px;text-transform:uppercase;">
                {studio_name.upper()}
              </h1>
              <p style="margin:12px 0 0;font-size:11px;color:#999999;letter-spacing:4px;text-transform:uppercase;font-weight:500;">
                ✦ Welcome Home ✦
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:48px 40px;">
              <h2 style="margin:0 0 16px;font-size:28px;font-weight:300;color:#1a1a1a;line-height:1.2;">
                Congratulations, <span style="font-style:italic;">{lead.name}</span>
              </h2>
              <p style="margin:0 0 32px;font-size:15px;color:#666666;line-height:1.7;">
                Your project with {studio_name} is officially underway. To begin, please
                <strong style="color:#333333;">activate your secure client portal</strong> 
                where you can track design renders, procurement, and site progress in real time.
              </p>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin:0 0 48px;">
                <tr>
                  <td style="background:#333333;border-radius:4px;padding:0;">
                    <a href="{signup_url}" style="display:block;padding:18px 40px;font-size:12px;font-weight:600;color:#ffffff;text-decoration:none;letter-spacing:3px;text-transform:uppercase;">
                      Activate Your Portal
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size:12px;color:#999999;margin-bottom:40px;">
                Note: This activation link will expire in 7 days for your security.
              </p>

              <!-- What to Expect -->
              <p style="margin:0 0 24px;font-size:10px;color:#999999;letter-spacing:3px;text-transform:uppercase;font-weight:600;">
                The Journey Ahead
              </p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:16px 0;border-bottom:1px solid #f5f5f5;">
                    <strong style="color:#1a1a1a;font-size:14px;display:block;margin-bottom:4px;">1. Design Discovery</strong>
                    <span style="font-size:13px;color:#777;line-height:1.5;">Concept renders and technical blueprints will appear in your "Documents" vault.</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 0;border-bottom:1px solid #f5f5f5;">
                    <strong style="color:#1a1a1a;font-size:14px;display:block;margin-bottom:4px;">2. Procurement Tracking</strong>
                    <span style="font-size:13px;color:#777;line-height:1.5;">Approve selections for finishes, furnishings, and materials through the portal.</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 0;border-bottom:1px solid #f5f5f5;">
                    <strong style="color:#1a1a1a;font-size:14px;display:block;margin-bottom:4px;">3. Execution & Milestones</strong>
                    <span style="font-size:13px;color:#777;line-height:1.5;">Real-time site progress updates and payment ledger management.</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 0;">
                    <strong style="color:#1a1a1a;font-size:14px;display:block;margin-bottom:4px;">4. Design Portfolio</strong>
                    <span style="font-size:13px;color:#777;line-height:1.5;">While we build your dream, stay inspired by our <a href="{studio_portfolio}" style="color:#333;text-decoration:underline;">latest design masterpieces</a>.</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 0;">
                    <strong style="color:#1a1a1a;font-size:14px;display:block;margin-bottom:4px;">5. Project Handover</strong>
                    <span style="font-size:13px;color:#777;line-height:1.5;">Final quality audit, snag list resolution, and digital handover kit.</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#ffffff;padding:40px;border-top:1px solid #f0f0f0;text-align:center;">
              <p style="margin:0 0 8px;font-size:12px;color:#999;">
                {studio_name} &nbsp;·&nbsp; <a href="{studio_website}" style="color:#333333;text-decoration:none;">{studio_website}</a>
              </p>
              <p style="margin:0;font-size:11px;color:#cccccc;">
                © 2026 {studio_name}. All rights reserved.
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

    text_body = f"""Welcome Home, {lead.name}!

Congratulations! Your project with {studio_name} is officially underway.

To access your secure client portal, please activate your account via the link below:
{signup_url}

(This link expires in 7 days)

The Journey Ahead:
1. Design Discovery — renders and blueprints
2. Procurement — material approvals
3. Execution — progress and milestones
4. Design Masterpieces — {studio_portfolio}
5. Project Handover — final audit and handover kit

Warm regards,
The {studio_name} Team
{studio_email}
"""

    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_body,
            from_email=f"{studio_name} <{settings.DEFAULT_FROM_EMAIL}>",
            to=[lead.email],
            reply_to=[studio_email] if studio_email else [],
        )
        email.attach_alternative(html_body, "text/html")
        email.send()
        logger.info(f"[PortalInvite] Invitation sent to {lead.email} for project {project.id}")
        return True
    except Exception as e:
        logger.error(f"[PortalInvite] Failed to send invitation email to {lead.email}: {e}")
        return False
