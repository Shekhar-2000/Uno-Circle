# Uno Suite CRM — System Workflow Diagram

---

## 1. HIGH-LEVEL SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         UNO SUITE CRM ECOSYSTEM                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │  EXTERNAL SOURCES                                                    │  │
│   ├──────────────────────────────────────────────────────────────────────┤  │
│   │ • Website Lead Form (/)                                              │  │
│   │ • Meta Lead Ads Webhook                                              │  │
│   │ • CSV Bulk Import (admin/leads/import)                               │  │
│   │ • Manual Admin Entry (Django /admin)                                 │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                    ↓                                          │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │  BACKEND API (Django REST)                                           │  │
│   ├──────────────────────────────────────────────────────────────────────┤  │
│   │ • Lead Model (name, phone, budget, status, source)                   │  │
│   │ • Project Model (linked to converted lead)                           │  │
│   │ • TeamMember Model (organization users)                              │  │
│   │ • Organization Model (plan tier, trial, payment)                     │  │
│   │ • Payment Model (Razorpay transactions)                              │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                    ↓                                          │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │  FRONTEND (Next.js)                                                  │  │
│   ├──────────────────────────────────────────────────────────────────────┤  │
│   │ • Hub Dashboard (leads overview, stats)                              │  │
│   │ • Admin Dashboard (table + Kanban view)                              │  │
│   │ • Analytics Page (lead sources, conversions)                         │  │
│   │ • Portal Page (client project visibility)                            │  │
│   │ • Pricing/Upgrade Pages                                              │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                                                               │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │  INTEGRATIONS                                                        │  │
│   ├──────────────────────────────────────────────────────────────────────┤  │
│   │ • Razorpay (payments)                                                │  │
│   │ • Gmail SMTP (emails)                                                │  │
│   │ • WhatsApp Cloud API (messaging)                                     │  │
│   │ • Meta Webhooks (lead ingestion)                                     │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. LEAD LIFECYCLE WORKFLOW

```
START
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ LEAD CAPTURE CHANNELS                                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Form A              Form B            Form C           Form D  │
│ (Website)           (Website)      (Meta Webhook)     (CSV)    │
│                                                                 │
│ Name                 Name          lead_id (Meta)     CSV Row  │
│ Phone                Email         name               Headers:  │
│ Email                Phone         phone              name,    │
│ Company              Budget        budget             phone,   │
│ Message              Project Type  source             budget   │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ LEAD CREATED IN DATABASE                                        │
├─────────────────────────────────────────────────────────────────┤
│ Status: "Cold" (default)                                        │
│ Source: website_form | meta_ads | manual | csv_import          │
│ Budget: (extracted from form)                                   │
│ Project Type: Residential | Commercial                          │
│ Property Category: (optional)                                   │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ AUTOMATED VALUE DROP (email + WhatsApp)                         │
├─────────────────────────────────────────────────────────────────┤
│ ✓ Email: "Here's your design guide"                            │
│ ✓ WhatsApp: Auto-message with resource link                    │
│ ✓ Timestamp logged in lead activity                            │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ PIPELINE STAGES (Builder/Sales Rep Updates)                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ STAGE 1: Cold                                                   │
│ └─ First touch, no response yet                                │
│    ↓ (Click follow-up / drag in Kanban)                        │
│                                                                 │
│ STAGE 2: Warm                                                   │
│ └─ Lead engaged, responded to outreach                         │
│    ↓                                                            │
│                                                                 │
│ STAGE 3: Intent                                                │
│ └─ Lead expressed interest in project                          │
│    ↓                                                            │
│                                                                 │
│ STAGE 4: CP (Confirmed Prospect)                               │
│ └─ Quote shared, in negotiation                                │
│    ↓                                                            │
│                                                                 │
│ STAGE 5: Site Visited                                          │
│ └─ Lead visited project site / office                          │
│    ↓                                                            │
│                                                                 │
│ STAGE 6: Converted                                             │
│ └─ Deal closed, project created                                │
│    ↓                                                            │
│                                                                 │
│ STAGE 7: Closed                                                │
│ └─ Final status (Won or Lost)                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ DEAL CONVERTED TO PROJECT                                       │
├─────────────────────────────────────────────────────────────────┤
│ • Project created, linked to lead                              │
│ • Phases initialized: Design → Procurement → Execution → HO    │
│ • Welcome email sent to project stakeholders                   │
│ • Client portal activated (if buyer added)                     │
└─────────────────────────────────────────────────────────────────┘
  ↓
END

```

---

## 3. FOLLOW-UP REMINDER WORKFLOW

```
BACKGROUND TASK: send_followup_reminders (runs via cron)
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ EVERY MORNING @ 9 AM                                            │
├─────────────────────────────────────────────────────────────────┤
│ Query all leads where:                                          │
│ • next_followup_date == TODAY                                  │
│ • status != "Closed"                                           │
│ • lead is assigned to a team member                            │
└─────────────────────────────────────────────────────────────────┘
  ↓
FOR EACH MATCHING LEAD:
  ├─ Send EMAIL to assigned team member
  │  Subject: "Follow-up due today: [Lead Name]"
  │  Body: Lead details + link to lead detail page
  │
  ├─ Send WhatsApp to team member (if phone on file)
  │
  └─ Log in lead activity: "Reminder sent to [Team Member]"
  ↓
END

```

---

## 4. TRIAL & PAYMENT WORKFLOW

```
BUILDER SIGNUP
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ SELECT PLAN (during registration)                               │
├─────────────────────────────────────────────────────────────────┤
│ • Starter (Free forever)                                        │
│ • Pro (14-day trial → ₹999/mo)                                  │
│ • Business (14-day trial → ₹2499/mo)                            │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ ACCOUNT CREATED                                                 │
├─────────────────────────────────────────────────────────────────┤
│ Organization.is_paid = False                                    │
│ Organization.paid_until = TODAY + 14 days                       │
│ Organization.plan = selected_plan                               │
│                                                                 │
│ ✓ Welcome email sent with plan details + quick start guide     │
│ ✓ Trial banner appears on /hub page                            │
└─────────────────────────────────────────────────────────────────┘
  ↓
  ├─ TIMELINE: Days 1-11 (Blue banner: "X days left")
  │
  ├─ TIMELINE: Days 12-14 (Yellow banner: "URGENT: X days left")
  │
  └─ TIMELINE: Day 15+ (Red banner: "Trial expired" + Upgrade btn)
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ BUILDER CLICKS "UPGRADE NOW"                                    │
├─────────────────────────────────────────────────────────────────┤
│ → Redirect to /upgrade page                                     │
└─────────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ RAZORPAY PAYMENT FLOW                                           │
├─────────────────────────────────────────────────────────────────┤
│ 1. Builder clicks plan card → initiate checkout                │
│ 2. API calls: POST /api/payments/create-order/                 │
│    ↓ Returns: Razorpay order_id                                │
│                                                                 │
│ 3. Razorpay modal opens (in-browser)                           │
│    ↓ Builder enters card details                               │
│                                                                 │
│ 4. Payment success → callback to frontend                      │
│    ↓ API calls: POST /api/payments/verify/                     │
│                                                                 │
│ 5. Backend verifies signature (security check)                 │
│    ↓ Updates: Organization.is_paid = True                      │
│    ↓ Updates: Organization.paid_until = today + 30 days        │
│    ↓ Stores: razorpay_subscription_id                          │
│                                                                 │
│ 6. ✓ Payment confirmation email sent                           │
│ 7. ✓ Trial banner disappears from /hub                         │
│ 8. ✓ Redirect to /hub (plan now active)                        │
└─────────────────────────────────────────────────────────────────┘
  ↓
END (Subscription active for 30 days)

```

---

## 5. KANBAN BOARD & DRAG-DROP WORKFLOW

```
BUILDER AT /admin PAGE
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ VIEW MODE TOGGLE (top-right of page)                            │
├─────────────────────────────────────────────────────────────────┤
│ [☰ Table] <→> [⊞ Kanban]                                        │
└─────────────────────────────────────────────────────────────────┘
  ↓
IF KANBAN MODE:
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ KANBAN BOARD DISPLAY                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│ │ COLD   │ │ WARM   │ │ INTENT │ │  CP    │ │ SITE   │ │CONVERT.│ │ CLOSED │
│ │        │ │        │ │        │ │        │ │VISITED │ │        │ │        │
│ │┌──────┐│ │┌──────┐│ │┌──────┐│ │┌──────┐│ │┌──────┐│ │┌──────┐│ │┌──────┐│
│ ││John D││ ││Mary K││ ││Ahmed S││ ││Priya M││ ││Ravi P││ ││Suresh││ ││Anita D││
│ ││Budget││ ││5.5L  ││ ││6.2L  ││ ││4.8L  ││ ││7.0L  ││ ││5.0L  ││ ││8.5L  ││
│ │└──────┘│ │└──────┘│ │└──────┘│ │└──────┘│ │└──────┘│ │└──────┘│ │└──────┘│
│ │        │ │        │ │┌──────┐│ │        │ │        │ │        │ │        │
│ │        │ │        │ ││Dev P ││ │        │ │        │ │        │ │        │
│ │        │ │        │ ││3.5L  ││ │        │ │        │ │        │ │        │
│ │        │ │        │ │└──────┘│ │        │ │        │ │        │ │        │
│ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘
│
└─────────────────────────────────────────────────────────────────┘
  ↓
BUILDER DRAGS CARD (e.g., "John D" from COLD to WARM):
  ├─ Mouse down on card
  ├─ Drag to target column
  ├─ Target column highlights (blue)
  ├─ Drop card
  │
  ├─ FRONTEND: Optimistic update (card moves immediately)
  │
  ├─ BACKEND: API call PATCH /api/leads/{id}/
  │  Payload: { "status": "Warm" }
  │
  ├─ DATABASE: Lead.status updated to "Warm"
  │
  ├─ API response: { "id": 123, "name": "John D", "status": "Warm", ... }
  │
  └─ ✓ Card stays in new column (or reverts if API error)
  ↓
END

```

---

## 6. LEAD IMPORT WORKFLOW

```
BUILDER AT /admin PAGE
  ↓
┌─────────────────────────────────────────────────────────────────┐
│ CSV IMPORT BUTTONS (top of leads section)                       │
├─────────────────────────────────────────────────────────────────┤
│ [⇪ Import CSV] [↓ Template]                                    │
└─────────────────────────────────────────────────────────────────┘
  ↓
OPTION A: DOWNLOAD TEMPLATE
  ├─ Click [↓ Template]
  ├─ Browser downloads: leads_import_template.csv
  │  Contains: name, phone, email, budget, project_type, 
  │            property_category, lead_source, status, notes
  │  + 1 example row
  └─ Builder fills in their leads
  ↓
OPTION B: IMPORT CSV
  ├─ Click [⇪ Import CSV]
  ├─ File dialog opens
  ├─ Select .csv file from computer
  │
  ├─ FRONTEND: Read file as text
  ├─ Parse CSV: convert to array of objects
  ├─ Validate headers: check required columns (name, phone, budget, project_type)
  │
  ├─ API call: POST /api/leads/import/
  │  Payload: { "leads": [ { "name": "...", "phone": "...", ... }, ... ] }
  │
  ├─ BACKEND: Validate each row
  │  • Check phone is valid
  │  • Check budget is numeric
  │  • Check project_type is valid (Residential | Commercial)
  │
  ├─ DATABASE: Bulk create Lead objects (if all validation passes)
  │
  ├─ ✓ API response: { "imported": 15, "errors": [], "success": true }
  │
  └─ ✓ UI shows success toast: "15 leads imported"
  ↓
NEW LEADS APPEAR IN DASHBOARD:
  ├─ Status: "Cold" (default)
  ├─ Source: "csv_import"
  ├─ Activity log: "Imported via CSV"
  └─ Value drop email/WhatsApp scheduled
  ↓
END

```

---

## 7. MULTI-TENANT SaaS ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│ ORGANIZATION (SaaS Tenant)                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Organization A (Builder 1)                                      │
│ ├─ org_id: 1                                                   │
│ ├─ name: "Mumbai Builders Ltd"                                 │
│ ├─ plan: "Pro"                                                 │
│ ├─ is_paid: True                                               │
│ ├─ paid_until: 2026-06-19                                      │
│ ├─ razorpay_subscription_id: "sub_ABC123"                      │
│ │                                                              │
│ ├─ Users (Team Members):                                       │
│ │ ├─ user_1: hardik@mumbai.com (Owner)                       │
│ │ ├─ user_2: sales_rep_1@mumbai.com (Sales Rep)              │
│ │ └─ user_3: sales_rep_2@mumbai.com (Sales Rep)              │
│ │                                                              │
│ ├─ Leads:                                                      │
│ │ ├─ lead_id: 101, 102, 103, ... (150 total)                 │
│ │                                                              │
│ └─ Projects:                                                   │
│    ├─ project_id: P1, P2, P3 (25 conversions)                 │
│                                                              │
│ Organization B (Builder 2)                                      │
│ ├─ org_id: 2                                                   │
│ ├─ name: "Pune Construction Co"                               │
│ ├─ plan: "Starter" (free)                                     │
│ ├─ is_paid: False                                             │
│ ├─ paid_until: 2026-05-28 (trial expires)                     │
│ │                                                              │
│ ├─ Users:                                                      │
│ │ └─ user_4: founder@puneconst.com (Owner)                   │
│ │                                                              │
│ ├─ Leads:                                                      │
│ │ └─ lead_id: 201, 202, ... (45 total)                       │
│ │                                                              │
│ └─ Projects:                                                   │
│    └─ project_id: P4 (5 conversions)                          │
│                                                              │
│ (More organizations...)                                        │
│                                                              │
└─────────────────────────────────────────────────────────────────┘

ISOLATION:
  • Org A users can ONLY see Org A leads/projects
  • Org B users can ONLY see Org B leads/projects
  • API uses JWT token to identify user + org
  • All queries filtered by: Lead.organization == request.user.organization

```

---

## 8. EMAIL & NOTIFICATION FLOWS

```
┌─────────────────────────────────────────────────────────────────┐
│ AUTOMATED EMAIL TRIGGERS                                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ TRIGGER 1: LEAD SIGNUP (Value Drop)                            │
│ ├─ Email: "Here's your interior design guide"                 │
│ ├─ Recipient: lead.email                                       │
│ ├─ When: Immediately after lead created                        │
│ └─ Status: Via SMTP (Gmail)                                    │
│                                                                 │
│ TRIGGER 2: BUILDER SIGNUP (Welcome)                            │
│ ├─ Email: "Welcome to Uno Suite! Here's how to get started"   │
│ ├─ Recipient: user.email (organization owner)                 │
│ ├─ When: After registration (before plan selection)            │
│ ├─ Contains: Plan info, trial expiry, quick start steps        │
│ └─ Status: Via SMTP (Gmail)                                    │
│                                                                 │
│ TRIGGER 3: PAYMENT SUCCESS                                     │
│ ├─ Email: "Payment confirmed! Your plan is now active"        │
│ ├─ Recipient: user.email                                       │
│ ├─ When: After Razorpay payment verified                       │
│ ├─ Contains: Plan tier, payment amount, subscription date      │
│ └─ Status: Via SMTP (Gmail)                                    │
│                                                                 │
│ TRIGGER 4: FOLLOW-UP DUE                                       │
│ ├─ Email: "Follow-up due today: [Lead Name]"                  │
│ ├─ Recipient: assigned_user.email                             │
│ ├─ When: Cron job runs at 9 AM                                │
│ ├─ Contains: Lead details, link to dashboard                  │
│ └─ Status: Via SMTP (Gmail)                                    │
│                                                                 │
│ TRIGGER 5: PROJECT CREATED (Portal Invite)                    │
│ ├─ Email: "You can now track your project via Uno Suite portal"│
│ ├─ Recipient: buyer.email (if added)                          │
│ ├─ When: Lead converted to project                            │
│ ├─ Contains: Magic link (no password needed)                   │
│ └─ Status: Via SMTP (Gmail)                                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ WHATSAPP MESSAGE FLOWS                                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ TRIGGER 1: VALUE DROP                                          │
│ ├─ Message: "Check out this interior design guide: [link]"    │
│ ├─ Recipient: lead.phone (via WhatsApp Cloud API)             │
│ ├─ When: Immediately after lead created                        │
│ └─ Status: Tracked in lead.last_whatsapp_followup             │
│                                                                 │
│ TRIGGER 2: FOLLOW-UP REMINDER (Future)                         │
│ ├─ Message: "Hi [Name], just checking in on your project..."  │
│ ├─ Recipient: lead.phone                                       │
│ ├─ When: Manual send or scheduled (Phase 2)                    │
│ └─ Status: Via WhatsApp Cloud API                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

```

---

## 9. CURRENT DATABASE SCHEMA (SIMPLIFIED)

```
┌──────────────────────────────────────────────────────────────────┐
│ User (Django default + custom fields)                           │
├──────────────────────────────────────────────────────────────────┤
│ id, username, email, password, first_name, last_name             │
│ organization_id (FK to Organization)                             │
│ created_at, updated_at                                           │
└──────────────────────────────────────────────────────────────────┘
                              ↓
┌──────────────────────────────────────────────────────────────────┐
│ Organization (Tenant)                                            │
├──────────────────────────────────────────────────────────────────┤
│ id, name, email, phone, address                                  │
│ plan: [Starter, Pro, Business]                                   │
│ is_paid: Boolean (False = trial, True = paid)                    │
│ paid_until: DateTime (when subscription expires)                 │
│ razorpay_subscription_id: String (recurring billing ID)          │
│ created_at, updated_at                                           │
└──────────────────────────────────────────────────────────────────┘
         ↓                               ↓
    ┌────────┴────────┐              ┌──────────┐
    ↓                 ↓              ↓          ↓
┌──────────┐    ┌──────────┐    ┌─────────┐  ┌──────────┐
│ Lead     │    │ Project  │    │ Team    │  │ Payment  │
│          │    │          │    │ Member  │  │          │
├──────────┤    ├──────────┤    ├─────────┤  ├──────────┤
│ id       │    │ id       │    │ id      │  │ id       │
│ org_id   │    │ org_id   │    │ org_id  │  │ org_id   │
│ name     │    │ name     │    │ user    │  │ amount   │
│ phone    │    │ lead_id  │    │ _id     │  │ currency │
│ email    │    │ status   │    │ role    │  │ status   │
│ budget   │    │ phases   │    │ created │  │ razorpay │
│ status   │    │ start_dt │    │ _at     │  │ _id      │
│ source   │    │ end_dt   │    └─────────┘  │ created  │
│ assigned │    │ notes    │                  │ _at      │
│ _to      │    │ created  │                  └──────────┘
│ last_wha │    │ _at      │
│ tsapp    │    └──────────┘
│ activity │         ↓
│ created  │    ┌─────────────┐
│ _at      │    │ AuditLog    │
└──────────┘    │ (Phase 2)   │
                └─────────────┘

```

---

## 10. PHASE 2 EXTENSION ARCHITECTURE (COMING JULY)

```
┌──────────────────────────────────────────────────────────────────┐
│ NEW MODELS (Phase 2)                                             │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│ Milestone                                  Buyer (Client Portal) │
│ ├─ id, project_id                          ├─ id, project_id     │
│ ├─ name (Foundation, Slab, etc)            ├─ name, phone        │
│ ├─ status (Planned/In Progress/Done)       ├─ email, unit_number │
│ ├─ planned_start_dt, planned_end_dt        ├─ magic_link (token) │
│ ├─ actual_start_dt, actual_end_dt          └─ created_at         │
│ └─ created_at                                                     │
│      ↓                                   BuyerPortalAccess       │
│   Task                                   ├─ buyer_id             │
│   ├─ id, milestone_id                    ├─ can_view_photos      │
│   ├─ title, description                  ├─ can_download_docs    │
│   ├─ assigned_to (FK TeamMember)          └─ created_at          │
│   ├─ status (To Do/In Progress/Done)                             │
│   ├─ due_date                            MobileAppUser          │
│   ├─ is_overdue (computed)               ├─ user_id             │
│   └─ created_at                          ├─ device_id            │
│                                          ├─ app_version          │
│   DailyProgressLog                       ├─ last_sync_at         │
│   ├─ id, project_id                      └─ created_at           │
│   ├─ date, created_by (TeamMember)                               │
│   ├─ workers_count, work_summary                                 │
│   ├─ issues_notes                        PushNotification       │
│   └─ created_at                          ├─ id, user_id         │
│      ↓                                    ├─ title, body         │
│   ProgressPhoto                          ├─ type (reminder/...) │
│   ├─ id, daily_log_id                    ├─ is_sent             │
│   ├─ image_url (S3 storage)              └─ created_at          │
│   ├─ caption                                                     │
│   ├─ is_buyer_visible (Boolean)                                 │
│   └─ created_at                                                 │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 11. API ENDPOINT ROADMAP

```
┌──────────────────────────────────────────────────────────────────┐
│ PHASE 1 (COMPLETE) ✅                                            │
├──────────────────────────────────────────────────────────────────┤
│ POST   /api/auth/register/           Create builder account      │
│ GET    /api/auth/me/                 Get current user + org      │
│ POST   /api/leads/create/            Add single lead             │
│ GET    /api/leads/list/              List all leads (paginated)  │
│ PATCH  /api/leads/{id}/              Update lead (status/notes)  │
│ POST   /api/leads/import/            Bulk CSV import            │
│ POST   /api/payments/create-order/   Create Razorpay order      │
│ POST   /api/payments/verify/         Verify payment signature    │
│ POST   /api/payments/webhook/        Razorpay webhook receiver  │
│ GET    /api/analytics/stats/         Lead source breakdown      │
│ GET    /api/projects/list/           List projects by org       │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│ PHASE 2 (COMING JULY) 📅                                         │
├──────────────────────────────────────────────────────────────────┤
│ POST   /api/projects/{id}/milestones/        Create milestone    │
│ PATCH  /api/milestones/{id}/                Update milestone    │
│ POST   /api/milestones/{id}/tasks/           Create task         │
│ PATCH  /api/tasks/{id}/                     Update task status  │
│ POST   /api/projects/{id}/daily-progress/   Log daily work      │
│ POST   /api/progress/{id}/photos/           Upload progress pic │
│ POST   /api/projects/{id}/buyers/           Add buyer to project│
│ GET    /api/portal/projects/{buyer_id}/    Buyer: view project │
│ GET    /api/portal/documents/{buyer_id}/   Buyer: download doc │
│ POST   /api/notifications/send/            Send push/email/SMS  │
│ GET    /api/projects/{id}/report/          Generate weekly PDF  │
└──────────────────────────────────────────────────────────────────┘

```

---

## 12. PHASE COMPARISON MATRIX

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        PHASE 1         PHASE 2         PHASE 3+            │
│                       (Complete)     (Jul-Sep 26)      (Oct 26+)           │
├────────────────────────────────────────────────────────────────────────────┤
│ LEAD MGMT             ✅ Full         ✅ Inherited      ✅ Enhanced         │
│ SIGNUP/AUTH           ✅ Multi-tenant ✅ Same           ✅ Same             │
│ PAYMENTS              ✅ Razorpay     ✅ Same           ✅ +Stripe (intl)   │
│ DASHBOARD             ✅ Basic stats  ⚙️ Advanced      ⚙️ Realtime         │
│                                                                             │
│ PROJECT MGMT          ❌ Not yet      ✅ Full Roadmap   ✅ Inherited        │
│ MILESTONES            ❌ No           ✅ Create/track   ✅ Gantt chart     │
│ TASKS                 ❌ No           ✅ Kanban (board) ✅ Inherited        │
│ SITE PHOTOS           ❌ No           ✅ Daily logs     ✅ Inherited        │
│ DOCUMENTS             ❌ No           ✅ Folder manager ✅ +Version control │
│                                                                             │
│ BUYER PORTAL          ⚠️  Basic       ✅ Full Access    ✅ Enhanced         │
│ PORTAL: Docs          ❌ No           ✅ Download      ✅ Inherited        │
│ PORTAL: Status        ❌ No           ✅ Timeline      ✅ +Photos visible  │
│ PORTAL: Payments      ❌ No           ✅ Schedule      ✅ Inherited        │
│                                                                             │
│ MOBILE APPS           ❌ No           ✅ Android        ✅ +iOS              │
│ APP: Sales Exec       ❌ No           ✅ Leads + tasks  ✅ Inherited        │
│ APP: Site Engineer    ❌ No           ✅ Daily log      ✅ +Offline sync    │
│ APP: Buyer            ❌ No           ❌ Not in scope   ✅ Read-only portal │
│                                                                             │
│ NOTIFICATIONS         ❌ Email only   ✅ Push + SMS     ✅ Inherited        │
│ ANALYTICS             ⚠️  Basic       ✅ Advanced       ✅ Predictive       │
│ RBAC                  ❌ No           ❌ Phase 3        ✅ Full RBAC       │
│                                                                             │
│ INTEGRATIONS          ✅ Meta, SMTP   ✅ Same           ✅ +Gmail, +Stripe  │
│ COMPLIANCE            ⚠️  Basic       ✅ GDPR-ready     ✅ +SOC 2          │
│                                                                             │
├────────────────────────────────────────────────────────────────────────────┤
│ USERS/CLIENTS         ~10 builders    ~60 builders      ~150+ builders      │
│ TARGET MRR            ₹0 (launching)  ₹8L               ₹20L+               │
│ TEAM SIZE             3 people        5 people          8+ people           │
│ DEPLOYMENT            Localhost       Staging + AWS     Multi-region        │
└────────────────────────────────────────────────────────────────────────────┘

Legend: ✅ Complete | ⚙️ In Progress | ⚠️ Partial | ❌ Not Started

```

---

## 13. DEPLOYMENT & INFRASTRUCTURE (Future)

```
DEVELOPMENT
└─ Localhost (Django dev server + Next.js dev server)

STAGING (To be set up in Phase 2)
└─ Staging environment for testing before production
   ├─ Backend: Django on AWS EC2 or Heroku
   ├─ Database: RDS PostgreSQL (staging instance)
   ├─ Frontend: Vercel (Next.js deployment)
   └─ CDN: Cloudfront (for static assets + images)

PRODUCTION (Phase 3+)
└─ Multi-region deployment for Dubai expansion
   ├─ Backend: Kubernetes cluster (AWS EKS or Digital Ocean)
   ├─ Database: RDS PostgreSQL (prod instance + replicas)
   ├─ Frontend: Vercel (global edge nodes)
   ├─ Media storage: AWS S3 (project documents + photos)
   ├─ Email: SendGrid (higher volume than Gmail SMTP)
   ├─ SMS: Twilio (WhatsApp + SMS at scale)
   ├─ Payments: Razorpay (India) + Stripe (International)
   └─ Monitoring: DataDog / NewRelic (logs, metrics, APM)

```

This comprehensive workflow diagram gives you a complete picture of how Uno Suite CRM flows from lead capture through project management!
