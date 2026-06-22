# Uno Suite CRM — Completed & Remaining Tasks

**Status:** Phase 3 Complete (May 29, 2026) | Phase 2 Starting (July 2026)  
**Last Updated:** 2026-05-19

---

## PHASE 1 — URGENT ✅ (COMPLETE)

All Phase 1 features implemented to replicate PM's (Paramantra) CRM.

### 1. Lead Management System ✅
- **Multi-channel lead capture** (website forms + Meta Ads webhooks)
- **Lead classification** (Budget, Project Type, Property Category, Status)
- **Lead detail page** with notes, activity history, next follow-up date
- **Team member assignment** (leads assigned to sales reps)
- **Status tracking** with inline dropdown updates

### 2. Dashboard & Analytics ✅
- **Hub (Home Dashboard):** Total leads, pipeline stats, follow-ups due today
- **CRM Admin Dashboard:** Leads table view with filters
- **Analytics Page:** Lead source breakdown, conversion metrics, performance charts
- **CSV Import:** Bulk lead upload with template download

### 3. Lead Automation ✅
- **Value Drop System:** Auto-sends design guide email + WhatsApp upon signup
- **Follow-up Reminders:** Scheduled via cron job (`send_followup_reminders` command)
- **Welcome Emails:** Sent to new builders and clients on portal
- **Payment Confirmation Emails:** Sent after Razorpay payment success

### 4. Lead Pipeline (Kanban View) ✅
- **7-column Kanban board:** Cold → Warm → Intent → CP → Site Visited → Converted → Closed
- **Drag-and-drop status updates:** Move leads between columns, API updates instantly
- **Table view toggle:** Switch between Kanban and table view at any time

### 5. Client Portal Access ✅
- **Portal signup link:** Clients receive invitation to set up account
- **Project visibility:** Clients can view project status and milestones
- **Document downloads:** Access approved documents and BOQs

### 6. SaaS Multi-Tenant Setup ✅
- **Organization model:** Tracks company, plan tier, trial status, payment details
- **User authentication:** JWT-based login for builders
- **Trial enforcement:** 14-day free trial with countdown banner
- **Plan tiers:** Starter, Pro, Business with feature limits

### 7. Payment Integration ✅
- **Razorpay integration:** Full payment flow (create order → verify → webhook)
- **Upgrade page:** Shows all 3 pricing plans with checkout modal
- **Subscription tracking:** `paid_until` date, `razorpay_subscription_id` stored
- **Payment webhook:** Handles Razorpay events (payment.authorized, etc.)

### 8. Marketing Website ✅
- **Landing page:** Lead capture form with company name, email, phone
- **Login/Register:** Authentication UI with plan selection
- **Pricing page:** Feature comparison, FAQ, CTA buttons
- **Contact page:** Contact form with WhatsApp + email links
- **Hub page:** Authenticated dashboard with trial banner

### 9. Database & Models ✅
- **Lead model:** name, phone, email, budget, project_type, property_category, status, notes, source
- **Project model:** linked to lead, phases (Design, Procurement, Execution, Handover)
- **TeamMember model:** linked to organization
- **Organization model:** plan tier, trial days, payment status
- **Payment model:** transaction history, Razorpay ID, amount, status

### 10. API Endpoints ✅
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/register/` | Builder signup |
| GET | `/api/auth/me/` | Current user + org status |
| POST | `/api/leads/list/` | Get all leads with filters |
| POST | `/api/leads/create/` | Add new lead |
| PATCH | `/api/leads/{id}/` | Update lead status/notes |
| POST | `/api/leads/import/` | Bulk import from CSV |
| POST | `/api/payments/create-order/` | Create Razorpay order |
| POST | `/api/payments/verify/` | Verify payment + activate plan |
| POST | `/api/payments/webhook/` | Razorpay webhook receiver |

---

## PHASE 2 — HIGH PRIORITY (IN PLANNING)

Phase 2 starts **July 2026** (Month 4–6). Focus: Project Management, Buyer Portal, Mobile App.

### Month 4 (July) — Project Management

#### Backend
- [ ] **Project timeline with milestones**
  - Create milestones: Foundation, Slab, Finishing, Handover, etc.
  - Milestone dates: start, end, status (Planned/In Progress/Delayed/Completed)
  - Track actual vs planned dates

- [ ] **Task board within milestones**
  - Create tasks inside each milestone
  - Assign to team members
  - Auto-reminder when overdue

- [ ] **Site progress updates**
  - Daily progress log (workers, work done, issues)
  - Photo attachments from site visits
  - Timestamp and responsible person tracking

- [ ] **Document management**
  - Folder structure (Contracts, BOQs, 3D Renders, Blueprints)
  - Upload/download with version history
  - Access control (internal vs buyer-visible)

#### Frontend
- [ ] **Task board UI:** To Do / In Progress / Blocked / Done columns
- [ ] **Project timeline:** Visual Gantt chart (planned vs actual)
- [ ] **Progress dashboard:** Overall % completion, delayed milestones in red
- [ ] **Document folder browser:** Drag-drop uploads, version history
- [ ] **Photo gallery:** Timeline of site progress photos

---

### Month 5 (August) — Buyer Portal + Mobile App

#### Backend
- [ ] **Buyer (client) management**
  - Add buyer to project: name, phone, unit number
  - SMS invite with magic link (no password)
  - Auto-generate payment schedule

- [ ] **Buyer portal endpoints**
  - GET project status, photos, milestones
  - GET payment schedule (Stage, Amount, Due Date, Status)
  - GET buyer-visible documents

- [ ] **Push notifications**
  - Follow-up reminders (builder)
  - Task overdue alerts (team)
  - Payment due reminders (buyer)

- [ ] **Offline sync support**
  - App saves updates locally
  - Syncs when connection restored
  - Conflict resolution strategy

#### Frontend
- [ ] **Buyer portal interface**
  - Project completion % with visual progress bar
  - Site photos timeline (filtered by permission)
  - Milestone status at a glance
  - Payment history + pending dues

- [ ] **Mobile app (Android + iOS)**
  - **Sales exec app:** Assigned leads, follow-ups for today, quick update UI
  - **Site engineer app:** Daily progress log, photo capture from camera, task status updates
  - **Buyer app:** Minimal read-only: project status, photos, payment schedule

- [ ] **App features**
  - Offline data sync
  - Push notifications
  - Photo capture + compression
  - GPS location tagging (optional)

---

### Month 6 (September) — Polish + Scale

#### Backend
- [ ] **Weekly progress report PDF**
  - Auto-generated every Monday
  - Summary of milestones, tasks, photos, issues
  - Email to buyer + builder

- [ ] **Performance & security**
  - Load test: 100 simultaneous users
  - Bug fixes from M4/M5 feedback
  - Database optimization queries

#### Frontend
- [ ] **iOS App Store submission**
- [ ] **Gantt timeline view** (planned vs actual milestone dates)
- [ ] **AED pricing** alongside INR

#### Sales & Operations
- [ ] **Target: 60 paying clients** by end of September
- [ ] **YC W27 application** submission
- [ ] **3 angel investor conversations** started
- [ ] **Stripe integration** for international payments (AED, USD, GBP)
- [ ] **Dubai market research:** Free zone vs mainland registration

---

## PHASE 3+ — MEDIUM PRIORITY (BACKLOG)

### Phase 3 Features (Month 7–8)
- [ ] Role-Based Access Control (RBAC)
  - Sales reps see only assigned leads
  - Managers see team visibility
  - Finance sees payments only
  - Admin full access

- [ ] Email sync integration (Gmail/Outlook)
  - Auto-log conversations in CRM
  - Sync attachments and metadata

- [ ] Proposal generator
  - Create branded proposals from lead page
  - Auto-insert client details
  - Track proposal sent/opened/accepted

- [ ] Real-time notifications
  - Desktop + mobile push
  - New lead assigned, deal won/lost alerts

- [ ] Advanced analytics
  - Funnel conversion rates by source
  - Win/loss reasons analysis
  - Sales cycle length tracking
  - Revenue forecasting

### Phase 4+ Features (NICE-TO-HAVE)
- [ ] Bulk actions (mass assign, status update, delete)
- [ ] Lead scoring (engagement-based ranking)
- [ ] Invoice generation + payment integration
- [ ] Vendor portal (shared workspace for contractors)

---

## BUSINESS & LEGAL (PARALLEL TRACK)

### Completed ✅
- [x] Landing page with email signup form
- [x] GitHub repository setup

### In Progress / Remaining ⏳
- [ ] Register Uno Suite as LLP/Pvt Ltd (HARDIK)
- [ ] DPIIT Startup India registration (tax benefits)
- [ ] Business bank account (HARDIK)
- [ ] Domain purchase: unosuite.in or unosuite.com
- [ ] Professional email: hello@unosuite.com
- [ ] Beta user recruitment (5 builder contacts)
- [ ] Staging environment setup

---

## MARKETING & SALES (PARALLEL TRACK)

### Phase 1 (Completed) ✅
- [x] LinkedIn company page
- [x] Lead capture landing page
- [x] Pricing page
- [x] Contact page
- [x] Demo signup flow

### Phase 2 (In Progress) ⏳
- [ ] Build-in-Public LinkedIn series (weekly posts)
- [ ] Product demo video (2 minutes)
- [ ] Beta user testing (2 weeks)
- [ ] Personalized WhatsApp outreach to 200 RERA builders
- [ ] Case study posts (3+ on LinkedIn)

### Phase 3 (July+) 📅
- [ ] Meta (Facebook/Instagram) paid ads campaign
- [ ] Google Search ads (real estate CRM keywords)
- [ ] Participate in 2 real estate WhatsApp groups
- [ ] Testimonial collection from beta users
- [ ] WhatsApp Business integration for support

---

## SUCCESS METRICS BY PHASE

| Phase | Target | Metric |
|-------|--------|--------|
| **Phase 1** | 30% faster deal closure | Sales velocity improvement |
| | 50% less support emails | Automation effectiveness |
| **Phase 2** | 60 paying clients | Market traction |
| | ₹8L+ MRR | Revenue target |
| | 3 clients on buyer portal | Feature adoption |
| **Phase 3** | 90% feature parity with Paramantra | Competitive positioning |
| **Overall** | Enterprise-ready CRM | Dubai market entry |

---

## Team Assignments

| Role | Member | Responsibility |
|------|--------|-----------------|
| **Backend** | BACKEND | Django API, integrations, migrations |
| **Frontend** | FRONTEND | Next.js UI, dashboards, mobile web |
| **Sales/Marketing/Ops** | HARDIK | User acquisition, partnerships, business setup |

---

## Key Files & Locations

**Backend**
- Models: `backend/leads/models.py`, `backend/projects/models.py`, `backend/accounts/models.py`
- Serializers: `backend/leads/serializers.py`, `backend/projects/serializers.py`
- Views: `backend/leads/views.py`, `backend/projects/views.py`, `backend/payments/views.py`
- Management Commands: `backend/leads/management/commands/`

**Frontend**
- Pages: `frontend/src/app/` (admin, hub, analytics, pricing, contact, login, register, upgrade)
- Components: `frontend/src/components/` (TrialBanner, KanbanBoard, etc.)
- API utilities: `frontend/src/lib/api.ts`

---

## How to Test

**Test Account (Exists)**
- Email: `testbuilder@demo.com`
- Password: `demo1234`
- Plan: Pro (14-day trial, ends May 13 2026)
- Login: `http://localhost:3000/login`

**Test Admin Account (Django)**
- Access at: `http://localhost:8000/admin`

**Workflows to Test**
1. **Signup → Trial:** Register new user, see 14-day trial banner
2. **Import CSV:** Download template, import leads from CSV
3. **Kanban Board:** Switch to Kanban view, drag lead between columns
4. **Payment:** Go to upgrade page, select plan, complete Razorpay payment
5. **Follow-ups:** Click follow-up button, set next date, check reminder
6. **Analytics:** View lead source breakdown, conversion rates on analytics page

