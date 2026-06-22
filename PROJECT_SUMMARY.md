# Uno Suite CRM - Project Documentation

## Project Overview
**Uno Suite CRM** is a comprehensive Customer Relationship Management and Project Management system designed for interior design studios. It streamlines the entire client lifecycle, from initial lead capture and automated marketing to project execution and client communication via a dedicated portal.

---

## Technical Stack

### Backend
- **Framework**: Django 6.0+ (Python)
- **API**: Django REST Framework (DRF)
- **Authentication**: JWT (SimpleJWT) for stateless sessions
- **Database**: SQLite (Development) / PostgreSQL (Production)
- **Integrations**: 
  - **WhatsApp Cloud API**: For automated client notifications.
  - **SMTP (Gmail)**: For automated lead "Value Drops" and welcome emails.
  - **Meta Webhooks**: For direct lead ingestion from Facebook/Instagram Ads.

### Frontend
- **Framework**: Next.js (TypeScript)
- **Styling**: Vanilla CSS Modules
- **State Management**: React Hooks & Context API
- **Data Visualization**: Chart.js for analytics and performance tracking.

---

## Core Features

### 1. Lead Management (`leads` app)
- **Capture**: Multi-channel lead ingestion (Website forms, Meta Ads Webhooks).
- **Classification**: Leads are categorized by Budget, Project Type (Residential/Commercial), and Property Category.
- **Automation ("Value Drop")**: Upon signup, leads automatically receive a "Value Drop" (e.g., a design guide) via Email and WhatsApp.
- **Follow-Ups**: Schedule and track follow-up tasks with automated status updates.
- **Analytics**: Comprehensive dashboard showing pipeline health, win rates, and source effectiveness.

### 2. Project Management (`projects` app)
- **Conversion**: Leads can be converted into active Projects once a deal is won.
- **Phasing**: Projects are broken down into Design, Procurement, Execution, and Handover phases.
- **Document Vault**: Centralized storage for Contracts, BOQs (Bill of Quantities), 3D Renders, and Blueprints.
- **Payment Milestones**: Track total project value against paid and pending milestones.

### 3. Client Portal
- **Secure Access**: Clients receive a unique invitation link to set up their portal account.
- **Transparency**: Clients can view project progress, download approved documents, and see their payment history/pending dues in real-time.
- **Communication**: Dedicated interface for project-related updates and timelines.

---

## Directory Structure

```text
CRM/
├── backend/                # Django REST API
│   ├── leads/              # Lead capture, webhooks, and analytics logic
│   ├── projects/           # Project tracking, portal backend, and payments
│   ├── studiouno/          # Core settings, JWT config, and root URLs
│   ├── media/              # User-uploaded documents and renders
│   └── requirements.txt    # Backend dependencies
├── frontend/               # Next.js Application
│   ├── src/app/            # App router pages (Admin, Portal, Login)
│   ├── src/lib/            # API utilities and helper functions
│   └── public/             # Static assets (logos, icons)
└── PROJECT_SUMMARY.md       # This file
```

---

## Setup & Installation

### Backend Setup
1. Create a virtual environment: `python -m venv venv`
2. Install dependencies: `pip install -r backend/requirements.txt`
3. Configure `.env` with `SECRET_KEY`, `DATABASE_URL`, and API tokens.
4. Run migrations: `python backend/manage.py migrate`
5. Start server: `python backend/manage.py run_server`

### Frontend Setup
1. Navigate to frontend: `cd frontend`
2. Install packages: `npm install`
3. Start dev server: `npm run dev`

---

## Future Roadmap (Phase 3+)
- **Mobile App**: Native mobile experience for on-site supervisors.
- **Invoicing**: Automated GST invoice generation.
- **Vendor Portal**: Shared workspace for external contractors and vendors.
