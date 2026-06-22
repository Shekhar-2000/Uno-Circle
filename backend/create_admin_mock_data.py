#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'studiouno.settings')
django.setup()

from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from leads.models import Lead, TeamMember, FollowUp
from projects.models import Project, ProjectPhase, Task, DailyUpdate

print("\n" + "="*60)
print("CREATING COMPREHENSIVE ADMIN/MANAGER MOCK DATA")
print("="*60)

# 1. CREATE ADMIN & MANAGER TEAM MEMBERS
print("\n[1] Creating Admin & Manager Users...")
print("-"*60)

admin_team_data = [
    {"username": "vikram_admin", "first_name": "Vikram", "last_name": "Desai", "role": "ADMIN", "is_admin": True},
    {"username": "kavya_manager", "first_name": "Kavya", "last_name": "Singh", "role": "MANAGER", "is_admin": False},
    {"username": "arjun_sales_lead", "first_name": "Arjun", "last_name": "Kapoor", "role": "SALES", "is_admin": False},
]

admin_team = {}
for data in admin_team_data:
    user, created = User.objects.get_or_create(
        username=data["username"],
        defaults={
            "first_name": data["first_name"],
            "last_name": data["last_name"],
            "email": f"{data['username']}@unosuite.com",
            "is_staff": data.get("is_admin", False),
        }
    )
    team_member, _ = TeamMember.objects.get_or_create(
        user=user,
        defaults={"role": data["role"], "is_active": True}
    )
    admin_team[user] = team_member
    print(f"[OK] {user.get_full_name()} ({data['role']})")

# Get existing team members
existing_sales = []
existing_engineer = None
for tm in TeamMember.objects.all():
    if tm.role in ["SALES", "DESIGN_CONSULTANT"]:
        existing_sales.append(tm.user)
    if tm.role == "ENGINEER":
        existing_engineer = tm.user

# 2. CREATE MANY LEADS FOR MANAGERS (diverse statuses)
print("\n[2] Creating 30+ Leads with Varied Statuses...")
print("-"*60)

lead_templates = [
    # NEW Leads (5)
    ("Modern Apartment A1", 5000000, "RESIDENTIAL", "APARTMENT", "NEW"),
    ("City Flat B2", 4500000, "RESIDENTIAL", "APARTMENT", "NEW"),
    ("Contemporary Home C3", 6000000, "RESIDENTIAL", "APARTMENT", "NEW"),
    ("Urban Residence D4", 5500000, "RESIDENTIAL", "APARTMENT", "NEW"),
    ("Smart City Living E5", 7000000, "RESIDENTIAL", "APARTMENT", "NEW"),

    # CONTACTED (5)
    ("Villa Paradise F6", 15000000, "RESIDENTIAL", "VILLA", "CONTACTED"),
    ("Luxury Estate G7", 18000000, "RESIDENTIAL", "VILLA", "CONTACTED"),
    ("Premium Bungalow H8", 16000000, "RESIDENTIAL", "VILLA", "CONTACTED"),
    ("Exclusive Villa I9", 20000000, "RESIDENTIAL", "VILLA", "CONTACTED"),
    ("Royal Residence J10", 22000000, "RESIDENTIAL", "VILLA", "CONTACTED"),

    # QUALIFIED (5)
    ("Office Complex K11", 25000000, "COMMERCIAL", "OFFICE", "QUALIFIED"),
    ("Business Hub L12", 28000000, "COMMERCIAL", "OFFICE", "QUALIFIED"),
    ("Corporate Space M13", 32000000, "COMMERCIAL", "OFFICE", "QUALIFIED"),
    ("Enterprise Building N14", 35000000, "COMMERCIAL", "OFFICE", "QUALIFIED"),
    ("Tech Park O15", 40000000, "COMMERCIAL", "OFFICE", "QUALIFIED"),

    # PROPOSAL_SENT (5)
    ("Residential Complex P16", 12000000, "RESIDENTIAL", "APARTMENT", "PROPOSAL_SENT"),
    ("Mixed Development Q17", 18000000, "COMMERCIAL", "OFFICE", "PROPOSAL_SENT"),
    ("Retail Space R18", 14000000, "COMMERCIAL", "OFFICE", "PROPOSAL_SENT"),
    ("Community Project S19", 10000000, "RESIDENTIAL", "APARTMENT", "PROPOSAL_SENT"),
    ("Commercial Hub T20", 24000000, "COMMERCIAL", "OFFICE", "PROPOSAL_SENT"),

    # CONTRACT_SIGNED (4)
    ("Design Project U21", 8000000, "RESIDENTIAL", "APARTMENT", "CONTRACT_SIGNED"),
    ("Interior Makeover V22", 3000000, "RESIDENTIAL", "APARTMENT", "CONTRACT_SIGNED"),
    ("Office Renovation W23", 6000000, "COMMERCIAL", "OFFICE", "CONTRACT_SIGNED"),
    ("Showroom Design X24", 4000000, "COMMERCIAL", "OFFICE", "CONTRACT_SIGNED"),

    # DEPOSIT_RECEIVED (3)
    ("Premium Living Y25", 9000000, "RESIDENTIAL", "APARTMENT", "DEPOSIT_RECEIVED"),
    ("Luxury Villa Z26", 21000000, "RESIDENTIAL", "VILLA", "DEPOSIT_RECEIVED"),
    ("Enterprise Building AA27", 38000000, "COMMERCIAL", "OFFICE", "DEPOSIT_RECEIVED"),

    # WON (5)
    ("Grand Villa Project BB28", 25000000, "RESIDENTIAL", "VILLA", "WON"),
    ("Metro Commercial CC29", 35000000, "COMMERCIAL", "OFFICE", "WON"),
    ("Luxury Apartments DD30", 18000000, "RESIDENTIAL", "APARTMENT", "WON"),
    ("Business Complex EE31", 42000000, "COMMERCIAL", "OFFICE", "WON"),
    ("Heritage Restoration FF32", 30000000, "RESIDENTIAL", "VILLA", "WON"),
]

sources = ["INSTAGRAM", "FACEBOOK_ADS", "WEBSITE", "REFERRAL", "WHATSAPP"]
leads_data = []

manager_user = list(admin_team.keys())[1]  # Kavya (manager)
for i, (name, value, ptype, pcat, status) in enumerate(lead_templates):
    # Assign roughly 70% to manager, 30% to other sales
    assigned_user = manager_user if i % 3 != 0 else existing_sales[i % len(existing_sales)] if existing_sales else manager_user
    assigned_tm = admin_team.get(assigned_user) or TeamMember.objects.filter(user=assigned_user).first()

    lead, _ = Lead.objects.get_or_create(
        name=name,
        phone=f"99{i:08d}",
        defaults={
            "email": f"lead{i}@example.com",
            "budget": "ABOVE_100L" if value > 30000000 else "50L_100L" if value > 15000000 else "25L_50L" if value > 8000000 else "10L_25L",
            "project_type": ptype,
            "property_category": pcat,
            "lead_source": sources[i % len(sources)],
            "status": status,
            "assigned_to": assigned_tm,
            "created_at": timezone.now() - timedelta(days=i),
        }
    )
    leads_data.append(lead)

print(f"[OK] Created {len(leads_data)} leads")

# 3. CREATE PROJECTS FROM WON LEADS
print("\n[3] Creating Projects & Phases from WON Leads...")
print("-"*60)

won_leads = [l for l in leads_data if l.status == "WON"]
projects = []

for lead in won_leads:
    project, created = Project.objects.get_or_create(
        lead=lead,
        defaults={
            "project_name": lead.name,
            "project_type": lead.project_type,
            "total_value": float({"VILLA": 25000000, "APARTMENT": 18000000, "OFFICE": 35000000}.get(lead.property_category, 20000000)),
            "status": "ACTIVE",
        }
    )
    if created:
        projects.append(project)

        # Create multiple phases for each project
        phases_data = [
            ("DESIGN", "IN_PROGRESS", 5),
            ("PROCUREMENT", "IN_PROGRESS", 3),
            ("EXECUTION", "IN_PROGRESS", 8),
            ("HANDOVER", "NOT_STARTED", 2),
        ]
        for phase_name, status, days in phases_data:
            phase, _ = ProjectPhase.objects.get_or_create(
                project=project,
                phase_name=phase_name,
                defaults={"status": status}
            )

print(f"[OK] Created {len(projects)} projects with phases")

# 4. CREATE MANY TASKS
print("\n[4] Creating 25+ Tasks with Various Statuses...")
print("-"*60)

task_templates = [
    ("Design Concept Review", "TODO", 3),
    ("Client Presentation", "IN_PROGRESS", 1),
    ("Site Survey & Analysis", "DONE", -2),
    ("Budget Finalization", "DONE", -1),
    ("Material Procurement", "IN_PROGRESS", 5),
    ("Vendor Coordination", "IN_PROGRESS", 4),
    ("Approval Documentation", "TODO", 2),
    ("Payment Processing", "DONE", 0),
    ("Quality Inspection", "BLOCKED", 7),
    ("Site Safety Audit", "TODO", 6),
    ("Progress Photography", "IN_PROGRESS", 3),
    ("Client Feedback Review", "TODO", 4),
    ("Design Modifications", "IN_PROGRESS", 5),
    ("Technical Drawings", "DONE", -3),
    ("Compliance Check", "TODO", 8),
    ("Contractor Meeting", "DONE", -1),
    ("Material Testing", "IN_PROGRESS", 4),
    ("Installation Planning", "TODO", 9),
    ("Progress Report", "DONE", 0),
    ("Final Walkthrough", "TODO", 15),
    ("Warranty Documentation", "TODO", 20),
    ("Post-Project Review", "TODO", 25),
    ("Client Satisfaction Survey", "TODO", 10),
    ("Archive Project Files", "TODO", 30),
    ("Testimonial Collection", "DONE", 5),
]

task_count = 0
for project in projects[:5]:  # Create tasks for first 5 projects
    phase = project.phases.first()
    if phase:
        for i, (title, status, days_offset) in enumerate(task_templates[:8]):
            assigned_user = list(admin_team.keys())[i % len(admin_team)]
            due_date = (timezone.now().date() + timedelta(days=days_offset))

            task, created = Task.objects.get_or_create(
                milestone=phase,
                title=title,
                defaults={
                    "status": status,
                    "due_date": due_date,
                    "description": f"Task: {title} for {project.project_name}",
                    "assigned_to": assigned_user,
                    "created_by": phase.project.lead.assigned_to.user if phase.project.lead.assigned_to else assigned_user,
                }
            )
            if created:
                task_count += 1

print(f"[OK] Created {task_count} tasks across projects")

# 5. CREATE MANY FOLLOW-UPS
print("\n[5] Creating 40+ Follow-ups with Mixed Status...")
print("-"*60)

followup_templates = [
    "Check design approval from client",
    "Send revised proposal with cost breakdown",
    "Confirm site visit with stakeholders",
    "Follow up on pending feedback",
    "Send updated project timeline",
    "Discuss payment terms and schedule",
    "Share reference projects for approval",
    "Schedule site inspection with engineer",
    "Get budget approval from finance",
    "Finalize contract terms with legal",
    "Coordinate with procurement team",
    "Check material availability",
    "Confirm contractor availability",
    "Prepare project kick-off meeting",
    "Send payment invoice to client",
    "Request site access permission",
    "Schedule pre-construction meeting",
    "Get final design approval",
    "Confirm material delivery date",
    "Arrange site safety briefing",
    "Check weather forecast for execution",
    "Prepare monthly progress report",
    "Schedule client check-in meeting",
    "Get quality inspection clearance",
    "Process warranty registration",
    "Collect client testimonial",
    "Schedule final handover meeting",
    "Verify all payments completed",
    "Archive project documentation",
    "Schedule post-project review",
]

followup_count = 0
manager_user = list(admin_team.keys())[1]  # Kavya (manager)

for i, lead in enumerate(leads_data):
    # Create 1-2 follow-ups per lead
    num_followups = 2 if i % 3 == 0 else 1
    for j in range(num_followups):
        note = followup_templates[(i + j) % len(followup_templates)]
        completed = (i + j) % 4 == 0  # 25% completed
        scheduled_date = timezone.now() + timedelta(days=(i + j) % 14)

        followup, created = FollowUp.objects.get_or_create(
            lead=lead,
            note=note,
            defaults={
                "scheduled_date": scheduled_date,
                "completed": completed,
                "completed_at": timezone.now() - timedelta(days=(i + j)) if completed else None,
                "created_by": manager_user,
            }
        )
        if created:
            followup_count += 1

print(f"[OK] Created {followup_count} follow-ups")

# 6. CREATE DAILY UPDATES
print("\n[6] Creating Daily Updates for Site Engineers...")
print("-"*60)

engineer_user = existing_engineer or list(admin_team.keys())[0]
update_count = 0

for project in projects:
    for days_back in range(10):
        date = (timezone.now().date() - timedelta(days=days_back))
        update, created = DailyUpdate.objects.get_or_create(
            project=project,
            date=date,
            defaults={
                "engineer": engineer_user,
                "worker_count": 12 + (days_back % 6),
                "work_done": f"Day {days_back}: Foundation inspection, Material verification, Safety compliance check for {project.project_name}",
                "issues": "Minor delays in material supply" if days_back % 4 == 0 else "Weather-related adjustments" if days_back % 5 == 0 else "",
            }
        )
        if created:
            update_count += 1

print(f"[OK] Created {update_count} daily updates")

# SUMMARY
print("\n" + "="*60)
print("COMPREHENSIVE MOCK DATA SETUP COMPLETE!")
print("="*60)

print(f"\nData Summary for Admin/Manager Dashboard:")
print(f"  - Admin/Manager Users: {len(admin_team)}")
print(f"  - Total Leads: {len(leads_data)}")
print(f"    * NEW: {len([l for l in leads_data if l.status == 'NEW'])}")
print(f"    * CONTACTED: {len([l for l in leads_data if l.status == 'CONTACTED'])}")
print(f"    * QUALIFIED: {len([l for l in leads_data if l.status == 'QUALIFIED'])}")
print(f"    * PROPOSAL_SENT: {len([l for l in leads_data if l.status == 'PROPOSAL_SENT'])}")
print(f"    * CONTRACT_SIGNED: {len([l for l in leads_data if l.status == 'CONTRACT_SIGNED'])}")
print(f"    * DEPOSIT_RECEIVED: {len([l for l in leads_data if l.status == 'DEPOSIT_RECEIVED'])}")
print(f"    * WON: {len([l for l in leads_data if l.status == 'WON'])}")
print(f"  - Projects Created: {len(projects)}")
print(f"  - Tasks: {task_count}")
print(f"  - Follow-ups: {followup_count}")
print(f"  - Daily Updates: {update_count}")

print(f"\nChart Data Ready:")
print(f"  [OK] Lead Status Distribution Pie Chart - 7 statuses")
print(f"  [OK] Task Completion Pie Chart - 4 statuses")
print(f"  [OK] Task Status Bar Chart - Multiple entries")
print(f"  [OK] Follow-ups Status Bar Chart - Completed vs Pending")
print(f"  [OK] Conversion Rate Gauge - Metric for {len([l for l in leads_data if l.status == 'WON'])} won leads")
print(f"  [OK] Lead Funnel Bar Chart - Total vs Won")

print(f"\nTest Instructions:")
print(f"  1. Go to http://localhost:3000/admin")
print(f"  2. Click Team tab")
print(f"  3. Select 'Kavya Singh' from member dropdown")
print(f"  4. View all 6 interactive charts with real data!")
print(f"  5. Try other date ranges (Today/Week/Month)")

print("\n" + "="*60 + "\n")
