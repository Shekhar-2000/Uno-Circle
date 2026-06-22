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

# 1. CREATE TEAM MEMBERS
print("="*50)
print("Creating Team Members...")
print("="*50)

team_members_data = [
    {"username": "rahul", "first_name": "Rahul", "last_name": "Singh", "role": "SALES"},
    {"username": "priya", "first_name": "Priya", "last_name": "Mehta", "role": "SALES"},
    {"username": "amit", "first_name": "Amit", "last_name": "Patel", "role": "ENGINEER"},
    {"username": "neha", "first_name": "Neha", "last_name": "Kumar", "role": "SALES"},
]

team_members = {}
for data in team_members_data:
    user, created = User.objects.get_or_create(
        username=data["username"],
        defaults={
            "first_name": data["first_name"],
            "last_name": data["last_name"],
            "email": f"{data['username']}@unosuite.com"
        }
    )
    team_member, _ = TeamMember.objects.get_or_create(
        user=user,
        defaults={"role": data["role"], "is_active": True}
    )
    team_members[user] = team_member
    print(f"[OK] {user.get_full_name()} ({data['role']})")

# 2. CREATE LEADS
print("\n" + "="*50)
print("Creating Leads...")
print("="*50)

lead_names = [
    ("Raj Bungalow Project", 10000000, "RESIDENTIAL", "VILLA"),
    ("Sharma Residence", 5000000, "RESIDENTIAL", "APARTMENT"),
    ("Patel Commercial", 25000000, "COMMERCIAL", "OFFICE"),
    ("Kumar Luxury Villa", 20000000, "RESIDENTIAL", "VILLA"),
    ("Singh Interior Redesign", 2000000, "RESIDENTIAL", "APARTMENT"),
    ("Gupta Apartment", 8000000, "RESIDENTIAL", "APARTMENT"),
    ("Verma Office Space", 15000000, "COMMERCIAL", "OFFICE"),
    ("Nair Home Makeover", 3000000, "RESIDENTIAL", "APARTMENT"),
    ("Desai Modern Flat", 6000000, "RESIDENTIAL", "APARTMENT"),
    ("Iyer Heritage Restoration", 30000000, "RESIDENTIAL", "VILLA"),
]

statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "CONTRACT_SIGNED", "DEPOSIT_RECEIVED", "WON", "WON"]
sources = ["INSTAGRAM", "FACEBOOK_ADS", "WEBSITE", "REFERRAL", "WHATSAPP"]

leads = []
for i, (name, value, ptype, pcat) in enumerate(lead_names):
    assigned_user = list(team_members.keys())[i % len(team_members)]
    status = statuses[i % len(statuses)]

    lead, _ = Lead.objects.get_or_create(
        name=name,
        phone=f"98{i:08d}",
        defaults={
            "email": f"lead{i}@example.com",
            "budget": "ABOVE_100L" if value > 20000000 else "50L_100L" if value > 10000000 else "25L_50L" if value > 5000000 else "10L_25L",
            "project_type": ptype,
            "property_category": pcat,
            "lead_source": sources[i % len(sources)],
            "status": status,
            "assigned_to": team_members[assigned_user],
            "created_at": timezone.now() - timedelta(days=i),
        }
    )
    leads.append(lead)
    print(f"[OK] {name} -> {assigned_user.get_full_name()} (Status: {status})")

# 3. CREATE PROJECTS & PHASES from WON leads
print("\n" + "="*50)
print("Creating Projects & Phases...")
print("="*50)

projects = []
won_leads = [l for l in leads if l.status == "WON"]

for lead in won_leads:
    project, created = Project.objects.get_or_create(
        lead=lead,
        defaults={
            "project_name": lead.name,
            "project_type": lead.project_type,
            "total_value": float({"VILLA": 20000000, "APARTMENT": 8000000, "OFFICE": 15000000}.get(lead.property_category, 10000000)),
            "status": "ACTIVE",
        }
    )
    if created:
        projects.append(project)
        print(f"[OK] Project: {project.project_name}")

        # Create project phases
        phases_data = ["DESIGN", "PROCUREMENT", "EXECUTION", "HANDOVER"]
        for phase_name in phases_data:
            phase, _ = ProjectPhase.objects.get_or_create(
                project=project,
                phase_name=phase_name,
                defaults={"status": "IN_PROGRESS" if phase_name != "HANDOVER" else "NOT_STARTED"}
            )
            print(f"  - Phase: {phase_name}")

# 4. CREATE TASKS
print("\n" + "="*50)
print("Creating Tasks...")
print("="*50)

task_titles = [
    "Design floor plan", "Client meeting", "Site survey",
    "Budget estimation", "Material selection", "Vendor coordination",
    "Progress photos", "Payment followup", "Site inspection", "Quality check"
]

today = timezone.now().date()
task_count = 0

for project in projects:
    phase = project.phases.first()
    if phase:
        for i, title in enumerate(task_titles[:5]):
            assigned_user = list(team_members.keys())[i % len(team_members)]
            status_choice = ["TODO", "IN_PROGRESS", "DONE", "BLOCKED"][i % 4]
            due_date = today + timedelta(days=(i % 10) - 3)

            task, created = Task.objects.get_or_create(
                milestone=phase,
                title=title,
                defaults={
                    "status": status_choice,
                    "due_date": due_date,
                    "description": f"Task: {title}",
                    "assigned_to": assigned_user,
                    "created_by": phase.project.lead.assigned_to.user,
                }
            )
            if created:
                task_count += 1
                print(f"[OK] Task: {title} -> {assigned_user.get_full_name()}")

# 5. CREATE FOLLOW-UPS
print("\n" + "="*50)
print("Creating Follow-ups...")
print("="*50)

followup_notes = [
    "Check design approval",
    "Send revised proposal",
    "Confirm site visit",
    "Follow up on feedback",
    "Send updated timeline",
    "Discuss payment terms",
    "Share reference projects",
    "Schedule inspection",
    "Get budget approval",
    "Finalize contract",
]

followup_count = 0
for i, lead in enumerate(leads):
    for j, note in enumerate(followup_notes[:3]):
        completed = (i + j) % 3 == 0
        scheduled_date = timezone.now() + timedelta(days=(i + j) % 7)
        created_user = list(team_members.keys())[i % len(team_members)]

        followup, created = FollowUp.objects.get_or_create(
            lead=lead,
            note=note,
            defaults={
                "scheduled_date": scheduled_date,
                "completed": completed,
                "completed_at": timezone.now() - timedelta(days=(i + j)) if completed else None,
                "created_by": created_user,
            }
        )
        if created:
            followup_count += 1

print(f"[OK] Created {followup_count} follow-ups")

# 6. CREATE DAILY UPDATES
print("\n" + "="*50)
print("Creating Daily Updates...")
print("="*50)

update_count = 0
for project in projects:
    engineer_user = [u for u, m in team_members.items() if m.role == "ENGINEER"]
    if not engineer_user:
        engineer_user = [list(team_members.keys())[0]]
    engineer = engineer_user[0]

    for days_back in range(7):
        date = (today - timedelta(days=days_back))
        update, created = DailyUpdate.objects.get_or_create(
            project=project,
            date=date,
            defaults={
                "engineer": engineer,
                "worker_count": 8 + (days_back % 4),
                "work_done": f"Progress on {project.project_name} - Day {days_back}",
                "issues": "Minor delays due to material shortage" if days_back % 3 == 0 else "",
            }
        )
        if created:
            update_count += 1

print(f"[OK] Created {update_count} daily updates")

print("\n" + "="*50)
print("[DONE] MOCK DATA SETUP COMPLETE!")
print("="*50)
print(f"\nSummary:")
print(f"   - Team Members: {len(team_members)}")
print(f"   - Leads: {len(leads)}")
print(f"   - Projects: {len(projects)}")
print(f"   - Tasks: {task_count}")
print(f"   - Follow-ups: {followup_count}")
print(f"   - Daily Updates: {update_count}")
print(f"\nGo to http://localhost:3000/admin -> Team tab to test!")
