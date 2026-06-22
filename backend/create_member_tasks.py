#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'studiouno.settings')
django.setup()

from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from projects.models import Project, ProjectPhase, Task

print("\n" + "="*60)
print("CREATING TASKS FOR TEAM MEMBERS")
print("="*60)

# Get all projects and phases
projects = Project.objects.all()
print(f"\nFound {projects.count()} projects")

# Get all team users
users = User.objects.filter(is_staff=False).exclude(username__in=['admin'])
print(f"Found {len(users)} team members")

if not projects.exists():
    print("\n[ERROR] No projects found. Need projects to create tasks.")
    print("Please create WON leads first to generate projects.")
    exit(1)

if not users.exists():
    print("\n[ERROR] No team members found.")
    exit(1)

# Task templates with varied statuses
task_templates = [
    ("Design Concept Review", "TODO", 3),
    ("Client Presentation", "IN_PROGRESS", 1),
    ("Site Survey Analysis", "DONE", -2),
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
]

task_count = 0
today = timezone.now().date()

for project in projects[:10]:  # Create tasks for first 10 projects
    # Get first phase
    phase = project.phases.first()
    if not phase:
        continue

    # Assign tasks to different team members
    for i, (title, status, days_offset) in enumerate(task_templates[:10]):
        assigned_user = list(users)[i % len(users)]
        due_date = today + timedelta(days=days_offset)

        task, created = Task.objects.get_or_create(
            milestone=phase,
            title=title,
            defaults={
                "status": status,
                "due_date": due_date,
                "description": f"{title} for {project.project_name}",
                "assigned_to": assigned_user,
                "created_by": project.lead.assigned_to.user if project.lead.assigned_to else assigned_user,
            }
        )
        if created:
            task_count += 1
            assigned_name = assigned_user.get_full_name() or assigned_user.username
            print(f"[OK] Task: {title} [{status}] -> {assigned_name}")

print("\n" + "="*60)
print(f"TASK CREATION COMPLETE - Created {task_count} tasks")
print("="*60)

# Verify task distribution
print("\nTasks by User:")
from django.db.models import Count
for user in users:
    task_count_by_user = Task.objects.filter(assigned_to=user).count()
    if task_count_by_user > 0:
        done = Task.objects.filter(assigned_to=user, status='DONE').count()
        in_progress = Task.objects.filter(assigned_to=user, status='IN_PROGRESS').count()
        blocked = Task.objects.filter(assigned_to=user, status='BLOCKED').count()
        todo = Task.objects.filter(assigned_to=user, status='TODO').count()
        print(f"\n{user.get_full_name()}:")
        print(f"  Total: {task_count_by_user}")
        print(f"  Done: {done} | In Progress: {in_progress} | Blocked: {blocked} | Todo: {todo}")

print("\n" + "="*60)
print("Now refresh your browser to see updated charts!")
print("="*60 + "\n")
