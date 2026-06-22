# Uno Suite CRM Progress Checklist

Based on the current project documentation and codebase, here is the status of the requested tasks.

## Business & Legal Setup
- [ ] Register Uno Suite as a separate legal entity (LLP or Pvt Ltd) — Contact CA, takes 2–3 weeks (HARDIK)
- [ ] Register as DPIIT Startup India (tax benefits + investor credibility) (HARDIK)
- [ ] Open a dedicated business bank account for Uno Suite (HARDIK)
- [ ] Set up Razorpay account for collecting payments from Indian clients (HARDIK)
- [ ] Purchase domain: unosuite.in or unosuite.com (whichever available) (HARDIK)
- [ ] Set up professional email: hello@unosuite.com, hardik@unosuite.com (HARDIK)
- [x] Create a simple 'coming soon' landing page with email signup form (FRONTEND)  *(Implemented via the Lead Capture Form on the `/` public route)*

## Product & Tech Setup
- [x] Set up project code repository (GitHub) and share access with both developers (BACKEND)
- [ ] Set up staging environment (where the team tests before showing to clients) (BACKEND)
- [ ] Set up WhatsApp group and daily standup routine for the 3-person team (HARDIK)
- [ ] Create a shared Google Drive folder for all Uno Suite documents, designs, and notes (HARDIK)
- [x] Finalise the design of the CRM screens — lead card, pipeline board, dashboard (FRONTEND) *(Phase 3 Complete as per docs)*
- [ ] Identify and shortlist 5 builder contacts from H&H Digital client base to be beta users (HARDIK)

## Marketing Preparation
- [ ] Create Uno Suite LinkedIn company page and Instagram handle (HARDIK)
- [ ] Set up Meta Business Manager and create the first ad account for Uno Suite (HARDIK)
- [ ] Write the first 3 LinkedIn posts about the problem Uno Suite solves (no product reveal yet) (HARDIK)
- [ ] Create a 30-second video explaining the builder pain point (can be a talking-head on phone) (HARDIK)
- [ ] Build a basic list of 200 RERA-registered builder contacts from the MahaRERA / RERA portal (HARDIK)

## MONTH 2 — MAY 2026 · BUILD THE CRM & TEST INTERNALLY

### Product
- [ ] Builder can sign up with their company name and create their first project (BACKEND) *(Note: Current system is single-tenant. SaaS signup flow not yet implemented)*
- [x] Builder can add leads manually: name, phone, source, budget, unit interest (BACKEND) *(Implemented via Admin Dashboard `+ Add Lead` & API)*
- [ ] Leads show on a Kanban board (column-by-column: New → Contacted → Site Visit → Booked) (FRONTEND) *(Note: Implemented as a comprehensive Data Table view rather than a Kanban board)*
- [ ] Builder can move a lead from one column to another by dragging (FRONTEND) *(Note: Status updates are currently handled via inline dropdown menus rather than drag-and-drop)*
- [x] Each lead has a detail page: notes, activity history, next follow-up date (FRONTEND) *(Implemented via the Lead Detail Drawer)*
- [ ] System sends a reminder notification (email + SMS) when a follow-up is due (BACKEND) *(Note: Follow-ups are tracked on the dashboard, but automated reminder push notifications/cron jobs are not yet set up)*
- [x] Builder can add their team members and assign leads to them (BACKEND) *(Implemented via `TeamMember` model and assignment system)*
- [x] Basic dashboard shows: total leads, leads per stage, follow-ups due today (FRONTEND) *(Implemented via Dashboard Stats Grid)*
- [x] Builder can see a simple report: which source is giving the most leads (FRONTEND) *(Available via API stats endpoint and dashboard)*

### Beta Testing
- [ ] Book a call with each of the 5 shortlisted builder contacts to demo the product (HARDIK)
- [ ] Give all 5 builders free access to test the platform for 2 weeks (HARDIK)
- [ ] Collect feedback from each builder after one week: what's working, what's missing (HARDIK)
- [ ] Fix the top 5 issues the beta users reported before public launch (BACKEND, FRONTEND)
- [ ] Get at least 2 of the 5 beta users to agree to pay once launched (HARDIK)

### Marketing
- [ ] Launch the real Uno Suite website with: home page, pricing page, contact page (FRONTEND)
- [ ] Start a 'Build in Public' series — post weekly LinkedIn updates about building Uno Suite (HARDIK)
- [ ] Send a personalised WhatsApp message to the 200 RERA builder contacts (not a blast — personal) (HARDIK)
- [ ] Record a 2-minute product demo video showing the CRM in action — Use a real lead example from beta (HARDIK)

## MONTH 3 — JUNE 2026 · LAUNCH & GET FIRST PAYING CLIENTS

### Product — Final Before Launch
- [ ] Builders can upload a CSV file to import existing leads in bulk (BACKEND)
- [x] Leads coming in from Facebook/Instagram ads auto-appear in the CRM (Meta Lead Ads sync) (BACKEND) *(Implemented via Webhook Receiver)*
- [ ] Pricing and plan selection works — builder can pick Starter, Pro, or Business (BACKEND)
- [ ] Razorpay payment is live — builder pays and immediately gets access (BACKEND)
- [ ] Automated welcome email sent to new paying builders with onboarding guide (BACKEND) *(Note: Welcome emails are implemented for portal clients, but not for SaaS builders)*
- [ ] 14-day free trial works — no credit card required to start (BACKEND)

### Sales & Client Onboarding
- [ ] Convert the 2 committed beta users to paid plans (HARDIK)
- [ ] Do a live 30-minute onboarding call with every new paying client in Month 3 (HARDIK)
- [ ] Close at least 8 more paying clients through outreach, referrals, or inbound (HARDIK)
- [ ] Create a simple one-page PDF explaining Uno Suite's ROI for builders (HARDIK)
- [ ] Ask each paying client for a short video testimonial or written quote (HARDIK)

### Marketing — Paid Campaigns Live
- [ ] Launch first Meta Ad campaign targeting real estate developers in Indore, Pune, Mumbai (HARDIK)
- [ ] Launch first Google Search Ad campaign for keywords like 'real estate CRM India' (HARDIK)
- [ ] Set up a lead tracking spreadsheet: source → trial → paid (track every conversion manually) (HARDIK)
- [ ] Post at least 3 case study posts on LinkedIn showing how beta clients use Uno Suite (HARDIK)
- [ ] Join 2 real estate WhatsApp groups or forums and contribute useful content (no spam) (HARDIK)

## END-OF-PHASE MILESTONE
By end of June 2026: At least 10 builders are paying for Uno Suite. Monthly Recurring Revenue (MRR) is above ₹1.5 Lakh. The team can add a new client in under 30 minutes. Hardik has personally onboarded every client and collected feedback from each one.
