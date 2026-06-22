from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from leads.models import TeamMember


class Command(BaseCommand):
    help = 'Create a new team member user'

    def add_arguments(self, parser):
        parser.add_argument('--name', type=str, required=True, help='Full name (e.g., "Amit Patel")')
        parser.add_argument('--username', type=str, required=True, help='Username (e.g., "amit.patel")')
        parser.add_argument('--password', type=str, required=True, help='Password')
        parser.add_argument('--phone', type=str, default='', help='Phone number')
        parser.add_argument('--role', type=str, default='DESIGN_CONSULTANT',
                          choices=['SALES', 'DESIGN_CONSULTANT', 'MANAGER'],
                          help='Team role (default: DESIGN_CONSULTANT)')

    def handle(self, *args, **options):
        name = options['name']
        username = options['username']
        password = options['password']
        phone = options['phone']
        role = options['role']

        # Check if user already exists
        if User.objects.filter(username=username).exists():
            self.stdout.write(self.style.ERROR(f'User "{username}" already exists'))
            return

        # Create User
        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=name.split()[0] if ' ' in name else name,
            last_name=name.split()[1] if ' ' in name else '',
            is_staff=True,
        )

        # Create TeamMember
        team_member = TeamMember.objects.create(
            user=user,
            role=role,
            phone=phone,
            is_active=True,
        )

        self.stdout.write(self.style.SUCCESS('[OK] User created successfully'))
        self.stdout.write(f'  Username: {username}')
        self.stdout.write(f'  Name: {name}')
        self.stdout.write(f'  Role: {role}')
        self.stdout.write(f'  Password: {password}')
        if phone:
            self.stdout.write(f'  Phone: {phone}')
