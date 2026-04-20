# Uno Suite CRM — Project Documentation

**Project Name:** Uno Suite CRM  
**Studio:** Uno Suite  
**Date:** April 2026  
**Status:** Phase 3 Complete — Frontend Verified

---

## Overview

Uno Suite CRM is a custom-built client relationship management system designed for an interior design studio. It handles the complete lifecycle from initial lead capture to active project management, including a branded client-facing portal where clients can track their project progress, view shared documents, and monitor payment milestones.

---

## Tech Stack

### Backend

| Technology | Version | Purpose |
|---|---|---|
| Python | 3.x | Runtime |
| Django | 6.0.3 | Web framework |
| Django REST Framework | ≥ 3.15 | REST API layer |
| djangorestframework-simplejwt | ≥ 5.3 | JWT authentication |
| django-cors-headers | ≥ 4.3 | Cross-origin resource sharing |
| python-decouple | ≥ 3.8 | Environment variable management |
| Pillow | ≥ 10.0 | Image/file handling |
| psycopg | ≥ 3.1 | PostgreSQL driver |
| dj-database-url | ≥ 2.1 | Database URL parsing |
| requests | ≥ 2.31 | HTTP client (WhatsApp API) |
| SQLite | — | Development database |
| PostgreSQL | — | Production database (ready) |

### Frontend

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 16.2.1 | React framework (Turbopack) |
| React | 19.2.4 | UI library |
| TypeScript | ^5 | Type safety |
| ESLint | ^9 | Code linting |
| CSS Modules | — | Scoped component styling |

---

## Project Structure

```
CRM/
├── backend/                    # Active Django project
│   ├── studiouno/              # Django settings, root URLs, WSGI
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── serializers.py      # Custom JWT token serializer
│   ├── leads/                  # Lead management app
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── services/
│   │       ├── mailer.py
│   │       ├── whatsapp.py
│   │       └── value_drop.py
│   ├── projects/               # Project & portal app
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── services/
│   │       ├── welcome_email.py
│   │       └── deal_handshake.py
│   ├── media/                  # Uploaded files (documents)
│   ├── db.sqlite3
│   └── requirements.txt
│
├── frontend/                   # Next.js application
│   └── src/
│       ├── app/
│       │   ├── page.tsx                # Lead capture form (public)
│       │   ├── login/page.tsx          # Authentication
│       │   ├── admin/page.tsx          # Staff dashboard
│       │   ├── portal/page.tsx         # Client portal
│       │   ├── signup/page.tsx         # Portal onboarding
│       │   └── layout.tsx              # Root layout
│       ├── lib/
│       │   └── api.ts                  # JWT-aware API client
│       └── globals.css                 # Global design system
│
└── PROJECT_DOCUMENTATION.md
```

---

## Database Models

### `leads` App

#### TeamMember
Represents a staff member who can be assigned to leads.

| Field | Type | Notes |
|---|---|---|
| user | OneToOneField (User) | Links to Django auth |
| role | CharField | SALES / DESIGN_CONSULTANT / MANAGER |
| phone | CharField | Optional contact number |
| is_active | BooleanField | Controls availability in dropdowns |
| created_at | DateTimeField | Auto-set on creation |

#### Lead
Core lead object capturing all enquiry data.

| Field | Type | Notes |
|---|---|---|
| id | UUID | Primary key, auto-generated |
| name | CharField | Client name |
| email | EmailField | Optional |
| phone | CharField | Required |
| budget | CharField | 5 tiers: Under ₹50L → Above ₹5Cr |
| project_type | CharField | COMMERCIAL / RESIDENTIAL |
| lead_source | CharField | Instagram / Facebook Ads / Website / WhatsApp / Referral / Other |
| status | CharField | NEW → CONTACTED → QUALIFIED → PROPOSAL_SENT → CONTRACT_SIGNED → DEPOSIT_RECEIVED → WON / LOST |
| assigned_to | FK (TeamMember) | Nullable |
| value_drop_sent | BooleanField | Whether automation has fired |
| value_drop_sent_at | DateTimeField | Timestamp of send |
| value_drop_channel | CharField | NONE / EMAIL / WHATSAPP / BOTH |
| notes | TextField | Internal staff notes |
| created_at / updated_at | DateTimeField | Auto-managed |

#### FollowUp
Scheduled follow-up tasks per lead.

| Field | Type | Notes |
|---|---|---|
| lead | FK (Lead) | Parent lead |
| scheduled_date | DateTimeField | When to follow up |
| note | TextField | Task description |
| completed | BooleanField | Completion flag |
| completed_at | DateTimeField | Auto-set on completion |
| created_by | FK (User) | Who created the task |

---

### `projects` App

#### Project
Created when a lead is marked as WON. Central object for active project management.

| Field | Type | Notes |
|---|---|---|
| id | UUID | Primary key, auto-generated |
| lead | OneToOneField (Lead) | Source lead |
| client_user | FK (User) | Portal login account |
| project_name | CharField | Display name |
| project_type | CharField | Inherited from lead |
| address | TextField | Project site address |
| total_value | DecimalField | Contract value (₹) |
| current_phase | CharField | DESIGN / PROCUREMENT / EXECUTION / HANDOVER |
| status | CharField | ACTIVE / ON_HOLD / COMPLETED / CANCELLED |
| portal_slug | SlugField | Unique 12-char identifier for portal URL |
| start_date | DateField | Project start |
| expected_completion | DateField | Target end date |

#### ProjectPhase
Individual timeline entries within a project.

| Field | Type | Notes |
|---|---|---|
| project | FK (Project) | Parent project |
| phase_name | CharField | Display label |
| order | PositiveIntegerField | Sequence |
| status | CharField | NOT_STARTED / IN_PROGRESS / COMPLETED |
| start_date / end_date | DateField | Phase window |
| notes | TextField | Phase-specific notes |

#### Document
Files attached to a project, with client visibility control.

| Field | Type | Notes |
|---|---|---|
| project | FK (Project) | Parent project |
| title | CharField | Display name |
| category | CharField | CONTRACT / BOQ / RENDER_3D / BLUEPRINT / INVOICE / OTHER |
| file | FileField | Stored under `media/projects/documents/YYYY/MM/` |
| uploaded_by | FK (User) | Staff uploader |
| is_visible_to_client | BooleanField | Controls portal visibility |

#### PaymentMilestone
Payment schedule and tracking per project.

| Field | Type | Notes |
|---|---|---|
| project | FK (Project) | Parent project |
| title | CharField | Milestone label |
| amount | DecimalField | Amount due (₹) |
| due_date | DateField | Due date |
| status | CharField | PENDING / PAID / OVERDUE |
| paid_date | DateField | When payment was received |
| payment_reference | CharField | Transaction reference |
| order | PositiveIntegerField | Sequence |

#### PortalInvitation
Token-based one-time invite for client portal signup.

| Field | Type | Notes |
|---|---|---|
| token | UUID | Unique, auto-generated |
| project | OneToOneField (Project) | One invite per project |
| expires_at | DateTimeField | 7-day expiry |
| is_used | BooleanField | Prevents replay |

---

## API Endpoints

**Base URL:** `http://localhost:8000`

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/token/` | Public | Login — returns access token, refresh token, `is_staff`, `name` |
| POST | `/api/token/refresh/` | Public | Refresh access token using refresh token |
| POST | `/api/token/verify/` | Public | Verify token validity |

JWT configuration:
- Access token lifetime: **60 minutes**
- Refresh token lifetime: **7 days**
- Refresh tokens rotate on use and are blacklisted after rotation

---

### Leads (`/api/leads/`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Public | Submit a new lead from the web form |
| POST | `/webhook/` | Public | Receive leads from Meta Ads / WhatsApp webhooks |
| GET | `/list/` | Staff | List all leads with filtering (status, source, type, assignee, search) |
| GET | `/stats/` | Staff | Dashboard stats: total, new, value drops, win rate, follow-ups |
| GET | `/team/` | Staff | List active team members for assignment |
| GET | `/<uuid>/` | Staff | Single lead detail |
| PATCH | `/<uuid>/` | Staff | Update lead (status, notes, assigned_to) |
| POST | `/<uuid>/send-value-drop/` | Staff | Manually re-trigger Value Drop automation |
| GET | `/<uuid>/followups/` | Staff | List follow-ups for a lead |
| POST | `/<uuid>/followups/` | Staff | Create a follow-up for a lead |
| PATCH | `/followups/<id>/complete/` | Staff | Mark a follow-up as done |
| GET | `/followups/upcoming/` | Staff | Follow-ups due in the next 7 days |

---

### Projects (`/api/projects/`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Staff | List all projects |
| GET | `/<uuid>/` | Staff | Single project detail |
| PATCH | `/<uuid>/` | Staff | Update project fields |
| GET | `/<uuid>/documents/` | Staff | List all project documents |
| POST | `/<uuid>/documents/upload/` | Staff | Upload a document to a project |
| POST | `/<uuid>/milestones/` | Staff | Create a payment milestone |
| PATCH | `/phases/<id>/` | Staff | Update phase status/dates |
| PATCH | `/milestones/<id>/` | Staff | Update milestone status/reference |

#### Portal Endpoints (Client Access)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/portal/dashboard/` | Client | Project overview, payment summary |
| GET | `/portal/documents/` | Client | Client-visible documents |
| GET | `/portal/payments/` | Client | Payment ledger with milestones |
| GET | `/portal/timeline/` | Client | Project phase timeline |
| GET | `/portal/invitation/<token>/` | Public | Verify invitation token |
| POST | `/portal/signup/` | Public | Create client account + auto-login |

---

## Frontend Pages

### `/` — Lead Capture Form (Public)
The public-facing enquiry form. Entry point for all new leads.

**Features:**
- Hero section with studio branding and parallax background
- Form fields: name, phone, email, budget (5 tiers), project type (Residential/Commercial), lead source
- Client-side validation: required fields, phone regex, email format
- Submits to `POST /api/leads/`
- Success modal displayed on submission
- Triggers Value Drop automation automatically on the backend

---

### `/login` — Authentication
Staff and client login page with JWT token handling.

**Features:**
- Username/password authentication via `POST /api/token/`
- Stores access and refresh tokens in localStorage
- Role-based routing: `is_staff` → `/admin`, client → `/portal`
- Token expiry and refresh handled transparently via API client
- Session-expired redirect back to login

---

### `/admin` — Staff Dashboard (Authenticated: Staff)
Full lead and project management interface for the sales and design team.

**Lead Management:**
- Table view with columns: name, contact, project type, budget, source, assignee, status, value drop flag, follow-up count, date, actions
- Filters: status, source, project type, assignee, free-text search
- Inline status dropdown (updates immediately via PATCH)
- Inline assignee dropdown
- Stats cards: total leads, new today, value drops sent, win rate, overdue follow-ups, today's follow-ups

**Lead Detail Drawer:**
- Full contact info
- Lead classification (type, budget, source, creation date)
- Assignment management
- Status progression control
- Value Drop status + manual re-trigger button
- Follow-up list with completion tracking
- Follow-up creation form (date, note)
- Internal notes display

**Projects Tab:**
- Project list: name, client, phase, total value, amount paid, status
- Project detail drawer with portal activation link, document vault, financials summary

---

### `/portal` — Client Portal (Authenticated: Client)
Branded portal for clients to self-serve project information.

**Features:**
- Project overview: project name, type, start date
- Visual timeline with phase nodes (completed/in-progress/pending indicators)
- Document vault: categorized shared files (contracts, BOQs, renders, etc.)
- Payment ledger:
  - Summary: total contract value, paid to date, pending amount, completion percentage
  - Milestone list with amounts, due dates, and status badges
- Team member contact section: name, role, phone number
- Secure logout

---

### `/signup` — Portal Onboarding (Public)
Token-based client account creation flow.

**Features:**
- Verifies invitation token via `GET /api/projects/portal/invitation/<token>/`
- Displays project and client name
- Password setup with confirmation (min. 8 characters)
- Expiry check: shows error for invalid or expired tokens
- Auto-login after successful account creation
- Redirects to `/portal`

---

## Business Logic & Automation Services

### Value Drop (`leads/services/value_drop.py`)
Automatically triggered when a new lead is created (via form or webhook). Sends a welcome packet to the prospective client.

- Sends via **Email** and/or **WhatsApp** depending on available contact details
- Records channel used and timestamp on the Lead object
- Can be manually re-triggered by staff from the admin dashboard

### Email Service (`leads/services/mailer.py`)
Handles transactional email sending via Gmail SMTP.

- Configurable sender identity via environment variables
- Used for Value Drop and portal welcome emails

### WhatsApp Service (`leads/services/whatsapp.py`)
Integrates with **Meta WhatsApp Cloud API v21.0**.

- Sends template messages (e.g., `studio_uno_welcome`) to leads
- Configurable via `WHATSAPP_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`

### Deal Handshake (`projects/services/deal_handshake.py`)
Workflow triggered when a lead is converted to a project (status → WON).

- Creates the `Project` object
- Generates default `ProjectPhase` entries (Design, Procurement, Execution, Handover)
- Creates a `PortalInvitation` token (7-day expiry)
- Sends portal welcome email to the client

### Portal Welcome Email (`projects/services/welcome_email.py`)
Sends the client their portal invitation link after a project is created.

---

## Authentication & Security

- **JWT Bearer tokens** for all authenticated endpoints
- **Token blacklisting**: refresh tokens invalidated on rotation — prevents replay
- **Role separation**: `is_staff` flag controls access to `/admin` routes; portal clients access only their own project data
- **CORS**: configured to allow requests from `http://localhost:3000` (production origins via env var)
- **Environment-based secrets**: `SECRET_KEY`, credentials, and API tokens loaded via `.env` using `python-decouple` — nothing hardcoded in production settings
- **Invitation tokens**: UUID-based, single-use, time-limited (7 days), prevent unauthorized portal access

---

## Configuration (Environment Variables)

| Variable | Description |
|---|---|
| `SECRET_KEY` | Django secret key |
| `DEBUG` | `True` for dev, `False` for prod |
| `ALLOWED_HOSTS` | Comma-separated allowed domains |
| `DATABASE_URL` | PostgreSQL URL (defaults to SQLite) |
| `CORS_ALLOWED_ORIGINS` | Frontend origin (default: `http://localhost:3000`) |
| `EMAIL_HOST_USER` | Gmail address |
| `EMAIL_HOST_PASSWORD` | Gmail App Password |
| `STUDIO_NAME` | Studio display name |
| `STUDIO_EMAIL` | Studio contact email |
| `STUDIO_WEBSITE` | Studio website URL |
| `STUDIO_PORTFOLIO` | Portfolio URL (used in Value Drop) |
| `WHATSAPP_API_TOKEN` | Meta WhatsApp Cloud API token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp sender phone ID |
| `WHATSAPP_API_VERSION` | API version (default: `v21.0`) |
| `WHATSAPP_VALUE_DROP_TEMPLATE` | Template name (default: `studio_uno_welcome`) |

---

## Build & Run

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env          # fill in secrets
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver    # runs on :8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                   # runs on :3000
```

---

## Delivery Status

| Component | Status |
|---|---|
| Lead capture form (public) | Complete |
| JWT authentication (staff + client) | Complete |
| Admin dashboard — lead management | Complete |
| Admin dashboard — project management | Complete |
| Client portal | Complete |
| Portal invitation & signup flow | Complete |
| Value Drop automation (email + WhatsApp) | Complete |
| Webhook receiver (Meta Ads / WhatsApp) | Complete |
| Frontend build (zero errors) | Passing |
| TypeScript strict mode | Passing |
| Database schema & migrations | Complete |
| PostgreSQL production readiness | Ready |
