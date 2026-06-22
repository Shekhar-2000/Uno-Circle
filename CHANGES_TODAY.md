# Uno Suite CRM — Changes Made Today
**Date:** 29 April 2026

---

## 1. CSV Import — Download Template Button

**What changed:** Added a "↓ Template" button next to the "⇪ Import CSV" button on the admin dashboard.

**How to use:**
- Go to `http://localhost:3000/admin`
- Click **↓ Template** — downloads `leads_import_template.csv` with all column headers and one example row

**Required columns in CSV:** `name`, `phone`, `budget`, `project_type`
**Optional columns:** `email`, `lead_source`, `property_category`, `status`, `notes`

**Files changed:**
- `frontend/src/app/admin/page.tsx` — added `downloadCsvTemplate()` function and Template button

---

## 2. Multi-Tenant SaaS Signup (Task 4 — Plan Selection)

**What changed:** `Organization` model now tracks payment status, plan tier, and subscription expiry.

**New fields on Organization:**
- `is_paid` — whether the builder has ever paid
- `paid_until` — date their subscription expires
- `razorpay_subscription_id` — for recurring billing

**New API endpoint:**
- `GET http://localhost:8000/api/auth/me/` — returns current user + org plan status, trial days left

**Files changed:**
- `backend/accounts/models.py` — added payment fields + `is_active`, `trial_days_left` properties
- `backend/accounts/views.py` — added `me()` endpoint + welcome email on registration
- `backend/accounts/urls.py` — added `me/` route
- `backend/accounts/permissions.py` *(new)* — `IsOrgActive` permission class for trial/plan enforcement

---

## 3. Razorpay Payment Integration (Task 5)

**What changed:** Full Razorpay payment flow — create order, verify payment, webhook.

**New API endpoints:**
| Method | URL | Purpose |
|--------|-----|---------|
| POST | `http://localhost:8000/api/payments/create-order/` | Creates Razorpay order for a plan |
| POST | `http://localhost:8000/api/payments/verify/` | Verifies payment signature, activates plan |
| POST | `http://localhost:8000/api/payments/webhook/` | Handles Razorpay webhook events |

**Upgrade page:** `http://localhost:3000/upgrade`
- Shows all 3 pricing cards (Starter / Pro / Business)
- Click any plan → Razorpay checkout modal opens
- On payment success → plan activated, confirmation email sent, redirected to dashboard

**Setup required (one-time):**
Add your Razorpay API keys to `backend/.env`:
```
RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=xxxx
RAZORPAY_WEBHOOK_SECRET=xxxx
```
Get keys from: https://dashboard.razorpay.com/app/keys

**Files changed / created:**
- `backend/payments/` *(new app)*
  - `models.py` — `Payment` model tracking all transactions
  - `views.py` — create_order, verify_payment, razorpay_webhook
  - `urls.py` — payment routes
- `backend/studiouno/settings.py` — added `payments` app + Razorpay config keys
- `backend/studiouno/urls.py` — added `api/payments/` URL prefix
- `backend/requirements.txt` — added `razorpay>=2.0`
- `backend/.env` — added Razorpay key placeholders
- `frontend/src/app/upgrade/page.tsx` *(new)*
- `frontend/src/app/upgrade/page.module.css` *(new)*

---

## 4. 14-Day Free Trial Enforcement (Task 6)

**What changed:** Trial countdown banner appears on the hub page for all users on a free trial.

**Banner behaviour:**
- 🔵 Blue — more than 3 days left: "X days left in your free trial"
- 🟡 Yellow — 3 days or fewer: urgent warning
- 🔴 Red — trial expired: "Your free trial has expired"
- Clicking **Upgrade Now →** goes to `http://localhost:3000/upgrade`
- Banner disappears automatically once the builder upgrades to a paid plan

**How to test:**
1. Log in at `http://localhost:3000/login`
2. Go to `http://localhost:3000/hub`
3. Banner is visible at the top of the page

**Files changed / created:**
- `frontend/src/components/TrialBanner.tsx` *(new)*
- `frontend/src/app/hub/page.tsx` — added `<TrialBanner />` at top of page

---

## 5. Welcome Email on Signup (Task 7)

**What changed:** A welcome email is now sent automatically when a new builder signs up.

**Email contains:**
- Greeting with builder's first name
- Plan and trial end date
- 4-step quick-start guide
- Contact details for support

**Payment confirmation email** is also sent after a successful Razorpay payment, confirming the plan and `paid_until` date.

**Files changed:**
- `backend/accounts/views.py` — `_send_welcome_email()` called inside `register()`
- `backend/payments/views.py` — `_send_payment_email()` called inside `verify_payment()`

**Email config** is already set in `backend/.env`:
```
EMAIL_HOST_USER=shekhargiramkar2004@gmail.com
EMAIL_HOST_PASSWORD=jkex dmfv wrsp dysi
```

---

## 6. Test Account Created

A test builder account was created to verify the trial banner:

| Field | Value |
|-------|-------|
| Email | `testbuilder@demo.com` |
| Password | `demo1234` |
| Plan | Pro (14-day trial) |
| Trial ends | 13 May 2026 |

Login at: `http://localhost:3000/login`

---

## 7. Kanban Board View (Task 9)

**What changed:** Added a Kanban board view to the CRM leads dashboard alongside the existing table view.

**How to use:**
1. Go to `http://localhost:3000/admin`
2. Click **⊞ Kanban** toggle button in the top-right of the leads header
3. Click **☰ Table** to switch back

**7 pipeline columns:**
Cold → Warm → Intent → CP → Site Visited → Converted → Closed

**Files changed:**
- `frontend/src/app/admin/page.tsx` — added `viewMode` state, view toggle buttons, `KanbanBoard` component
- `frontend/src/app/admin/page.module.css` — added Kanban + view toggle CSS

---

## 8. Drag-and-Drop Lead Status (Task 10)

**What changed:** In Kanban view, leads can be moved between columns by dragging.

**How to use:**
1. Switch to Kanban view at `http://localhost:3000/admin`
2. Drag any lead card from one column and drop it on another
3. The status updates instantly via the API
4. Column turns blue when a card is dragged over it

**Files changed:**
- `frontend/src/app/admin/page.tsx` — HTML5 drag-and-drop in `KanbanBoard` component

---

## 9. Marketing Website — Pricing Page (Task 11)

**URL:** `http://localhost:3000/pricing`

**Contains:**
- Navigation bar with Sign In + Start Free Trial links
- Plan comparison cards (Starter / Pro / Business) with feature-by-feature breakdown
- FAQ section (5 common questions)
- Full-width dark CTA banner at the bottom
- Footer

**Files created:**
- `frontend/src/app/pricing/page.tsx`
- `frontend/src/app/pricing/page.module.css`

---

## 10. Marketing Website — Contact Page (Task 11)

**URL:** `http://localhost:3000/contact`

**Contains:**
- Contact info (email, WhatsApp, location)
- "Start Free Trial" box
- Contact form: name, email, phone, company, message
- Success confirmation screen after submission

**Files created:**
- `frontend/src/app/contact/page.tsx`
- `frontend/src/app/contact/page.module.css`

---

## Summary — All URLs

| Page | URL |
|------|-----|
| Home / Lead Form | `http://localhost:3000` |
| Login | `http://localhost:3000/login` |
| Register | `http://localhost:3000/register?plan=pro` |
| Hub (Dashboard Home) | `http://localhost:3000/hub` |
| CRM Dashboard (Leads + Kanban) | `http://localhost:3000/admin` |
| Analytics | `http://localhost:3000/analytics` |
| Upgrade / Pricing (in-app) | `http://localhost:3000/upgrade` |
| Pricing (marketing) | `http://localhost:3000/pricing` |
| Contact | `http://localhost:3000/contact` |
| Django Admin Panel | `http://localhost:8000/admin` |
| API — Register | `POST http://localhost:8000/api/auth/register/` |
| API — Me (org status) | `GET http://localhost:8000/api/auth/me/` |
| API — Create Payment Order | `POST http://localhost:8000/api/payments/create-order/` |
| API — Verify Payment | `POST http://localhost:8000/api/payments/verify/` |
| API — Razorpay Webhook | `POST http://localhost:8000/api/payments/webhook/` |
| API — Lead List | `GET http://localhost:8000/api/leads/list/` |
| API — CSV Import | `POST http://localhost:8000/api/leads/import/` |
| API — Follow-up Reminders | `python manage.py send_followup_reminders` |

---

## Migrations Applied Today

```
accounts.0002_organization_is_paid_organization_paid_until_and_more
payments.0001_initial
```

## Packages Installed Today

```
razorpay==2.0.1
```
