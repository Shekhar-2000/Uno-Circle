# Uno Suite CRM — Quick Reference Guide

---

## PROJECT STATUS AT A GLANCE

**Current Phase:** Phase 1 ✅ Complete (May 29, 2026)  
**Team Size:** 3 people (1 Backend, 1 Frontend, 1 Sales/Ops)  
**Next Phase:** Phase 2 starts July 2026  
**Milestone:** Launch with 10+ paying clients by June 30, 2026

---

## WHAT'S BEEN BUILT (Phase 1)

| Feature | Status | Impact |
|---------|--------|--------|
| **Lead Capture** (Multi-channel) | ✅ Complete | 4 lead sources (website form, Meta ads, CSV import, manual) |
| **Lead Pipeline** (7 stages) | ✅ Complete | Cold → Warm → Intent → CP → Site Visited → Converted → Closed |
| **Kanban Board** (Drag-drop) | ✅ Complete | Visual pipeline management |
| **Dashboard & Analytics** | ✅ Complete | Lead stats, source breakdown, conversion metrics |
| **Value Drop Automation** | ✅ Complete | Auto email + WhatsApp on signup |
| **Follow-up Reminders** | ✅ Complete | Cron job sends daily reminders at 9 AM |
| **SaaS Multi-tenant** | ✅ Complete | Support multiple builders, isolated data |
| **Trial System** | ✅ Complete | 14-day free trial with countdown banner |
| **Razorpay Payments** | ✅ Complete | Pay for Pro/Business plans via card |
| **Marketing Website** | ✅ Complete | Landing, Pricing, Contact pages |
| **Client Portal** (Basic) | ✅ Complete | Clients can view project status |
| **CSV Bulk Import** | ✅ Complete | Upload leads from template |

**Total Features Built:** 12 major features

---

## WHAT'S COMING (Phase 2 — July-Sep 2026)

| Month | Focus | Key Features |
|-------|-------|--------------|
| **July** | Project Management | Milestones, Tasks, Daily logs, Photo uploads |
| **August** | Buyer Portal + Mobile | Buyer access portal, Android app, Sales rep app, Site engineer app |
| **September** | Polish + Scale | iOS app, Performance testing, 60 paying clients, YC application |

**Total New Features:** 10+ features across project mgmt, mobile, buyer portal

---

## CORE WORKFLOWS IN 5 MINUTES

### 1. Builder Signs Up (5 min)
```
Register (email) → Select plan (Pro/Business = 14-day trial) 
→ Welcome email → Dashboard access → Trial banner appears
```

### 2. Add Lead (30 seconds)
```
Leads page → "+ Add Lead" → Enter name, phone, budget, type 
→ Lead created in "Cold" stage → Auto value drop email/WhatsApp
```

### 3. Move Lead Through Pipeline (Ongoing)
```
Kanban view → Drag lead card between columns 
→ Status updates in real-time → Activity logged
```

### 4. Set Follow-up Reminder (1 min)
```
Click lead → Set "Next followup date" → Cron job runs at 9 AM 
→ Email reminder sent to assigned rep
```

### 5. Convert Lead to Project (5 min)
```
Lead status = "Converted" → Project created 
→ Buyer invited to portal → Client sees project timeline + docs
```

### 6. Upgrade to Paid Plan (2 min)
```
Click "Upgrade Now" on trial banner → Select plan 
→ Razorpay checkout → Pay via card → Plan activated
```

---

## URLS CHEAT SHEET

### Public Pages
| URL | Purpose |
|-----|---------|
| `http://localhost:3000/` | Landing page + lead form |
| `http://localhost:3000/pricing` | Pricing & plan comparison |
| `http://localhost:3000/contact` | Contact form |

### Authenticated Pages
| URL | Purpose |
|-----|---------|
| `http://localhost:3000/login` | Builder login |
| `http://localhost:3000/register` | Builder signup |
| `http://localhost:3000/hub` | Dashboard home (with trial banner) |
| `http://localhost:3000/admin` | Leads dashboard (table + Kanban) |
| `http://localhost:3000/analytics` | Lead source analytics |
| `http://localhost:3000/upgrade` | Pricing (in-app, for trial users) |

### Admin & API
| URL | Purpose |
|-----|---------|
| `http://localhost:8000/admin` | Django admin panel |
| `http://localhost:8000/api/leads/list/` | API: Get all leads |
| `http://localhost:8000/api/payments/create-order/` | API: Create payment order |

---

## DATABASE: KEY FIELDS TO KNOW

### Organization (represents a builder's account)
```
id, name, email, plan (Starter|Pro|Business), 
is_paid (True/False), paid_until (date), razorpay_subscription_id
```

### Lead
```
id, name, phone, email, budget, status, source, 
assigned_to (TeamMember), next_followup_date, 
last_whatsapp_followup, notes, created_at
```

### Project (converted lead)
```
id, name, lead_id (FK), status, start_date, end_date, 
total_budget, paid_amount, remaining_amount, created_at
```

---

## API ENDPOINTS (PHASE 1)

### Authentication
```
POST   /api/auth/register/        { email, password, plan_choice }
GET    /api/auth/me/              Returns { user, org, trial_days_left, ... }
```

### Leads
```
GET    /api/leads/list/           Get all leads (paginated, filtered)
POST   /api/leads/create/         Add new lead
PATCH  /api/leads/{id}/           Update status, notes, next_followup_date
POST   /api/leads/import/         Bulk CSV import
```

### Payments
```
POST   /api/payments/create-order/     { plan_id } → Returns Razorpay order
POST   /api/payments/verify/           { order_id, signature } → Activates plan
POST   /api/payments/webhook/          (Razorpay sends this automatically)
```

### Analytics
```
GET    /api/analytics/stats/      { total_leads, by_status, by_source, ... }
```

---

## MOST IMPORTANT COMMANDS TO REMEMBER

### Backend (Django)
```bash
# Run migrations
python backend/manage.py migrate

# Create superuser (admin)
python backend/manage.py createsuperuser

# Start dev server
python backend/manage.py runserver

# Run follow-up reminders manually
python backend/manage.py send_followup_reminders

# Django shell (debug)
python backend/manage.py shell
```

### Frontend (Next.js)
```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

---

## TESTING CHECKLIST (What to Test When)

### After Code Changes (5 min)
- [ ] Backend migrations applied: `python manage.py migrate`
- [ ] Frontend builds: `npm run dev` (no errors)
- [ ] Login still works at `/login`
- [ ] Dashboard loads at `/admin`

### After Adding New Feature (15 min)
- [ ] Golden path works (happy case)
- [ ] Edge cases handled (empty data, invalid input)
- [ ] No console errors in browser
- [ ] API returns correct response
- [ ] Database updates correctly

### Before Launching New Phase
- [ ] All Phase 1 features still work (regression check)
- [ ] Load test with sample data (100+ leads)
- [ ] Mobile responsive check (use DevTools)
- [ ] Email sends correctly
- [ ] WhatsApp integration tested

---

## CURRENT TECH STACK

**Backend**
- Framework: Django 6.0 + DRF
- Database: SQLite (dev) / PostgreSQL (prod)
- Authentication: JWT (SimpleJWT)
- Email: Gmail SMTP
- Payments: Razorpay
- Messaging: WhatsApp Cloud API, Meta Webhooks

**Frontend**
- Framework: Next.js (React)
- Styling: CSS Modules
- State: React Hooks + Context API
- Charts: Chart.js
- HTTP: Fetch API

**Deployment**
- Backend: Django dev server (local)
- Frontend: Next.js dev server (local)
- (Staging/Prod TBD in Phase 2)

---

## COMMON ISSUES & SOLUTIONS

| Issue | Cause | Fix |
|-------|-------|-----|
| "Lead not appearing in dashboard" | Lead created without org association | Ensure user is logged in before creating lead |
| "Trial banner not showing" | API returning is_paid=True | Check Organization.paid_until date in DB |
| "Payment verification fails" | Razorpay signature mismatch | Verify RAZORPAY_KEY_SECRET in .env |
| "Email not sending" | Gmail SMTP credentials wrong | Check EMAIL_HOST_USER/PASSWORD in .env |
| "Kanban drag-drop not working" | API error on status update | Check browser console for error message |
| "CSV import fails" | Missing required columns | Ensure CSV has: name, phone, budget, project_type |

---

## FILE STRUCTURE (KEY DIRECTORIES)

```
CRM/
├── backend/
│   ├── leads/                  # Lead model, views, serializers
│   ├── projects/               # Project model, views
│   ├── accounts/               # User, Organization models
│   ├── payments/               # Razorpay integration
│   ├── studiouno/              # Settings, URLs, configs
│   ├── manage.py               # Django CLI
│   └── requirements.txt        # Python dependencies
│
├── frontend/
│   ├── src/app/                # Pages (hub, admin, analytics, pricing, etc)
│   ├── src/components/         # React components (TrialBanner, etc)
│   ├── src/lib/                # Utilities (api.ts, helpers)
│   ├── package.json            # NPM dependencies
│   └── next.config.js          # Next.js config
│
├── COMPLETED_AND_REMAINING_TASKS.md   # This comprehensive checklist
├── WORKFLOW_DIAGRAM.md                 # System architecture + flows
└── QUICK_REFERENCE.md                  # This file

```

---

## GLOSSARY

- **SaaS:** Software-as-a-Service (multi-tenant, paid tiers)
- **JWT:** JSON Web Token (stateless auth)
- **Lead:** Prospect/potential client
- **Pipeline:** Stages a lead goes through (Cold → Closed)
- **Value Drop:** Free content sent to lead (design guide)
- **Kanban:** Visual board with columns (drag-drop workflow)
- **Milestone:** Major project stage (Foundation, Slab, etc)
- **Buyer/Client:** Person buying the interior design project
- **Org:** Organization (builder's company account)

---

## NEXT STEPS (Immediate)

**For HARDIK (Sales/Ops):**
1. Contact 5 builder prospects for beta testing
2. Prepare sales deck showing Phase 1 features
3. Set up WhatsApp Business profile
4. Research RERA builder database in target markets

**For BACKEND:**
1. Set up staging environment (Heroku/AWS)
2. Prepare database migrations for Phase 2
3. Begin project milestone model design
4. Research mobile app framework (React Native vs native)

**For FRONTEND:**
1. Design Phase 2 UI mockups (project timeline, milestones)
2. Plan Kanban board for tasks
3. Prepare mobile app layout sketches

---

## SUCCESS METRICS

| Metric | Phase 1 Target | Phase 2 Target | Phase 3 Target |
|--------|---|---|---|
| **Paying Clients** | 0-2 beta | 10-20 early adopters | 60+ scaling |
| **MRR (₹)** | 0 (launch phase) | 1-3L | 8L+ |
| **Lead Conversion Rate** | 20% (builder perspective) | 25% | 30%+ |
| **System Uptime** | 95% | 99% | 99.9% |
| **Feature Requests** | Document for Phase 2 | Prioritize top 5 | Implement top 10 |

---

**Last Updated:** May 19, 2026  
**For Questions:** Refer to PROJECT_SUMMARY.md or WORKFLOW_DIAGRAM.md
