import csv
import io
import re
import urllib.request
from datetime import datetime

from django.core.management.base import BaseCommand

from leads.models import Lead

SHEET_CSV_URL = (
    "https://docs.google.com/spreadsheets/d/"
    "1zC910K-OuSZk4xfc-HjUAQaRQ1x75qXhXIVNNNkgkIo"
    "/export?format=csv&gid=0"
)

SKIP_STATUSES = {"TEST LEAD", "DUPLICATE", "JUNK"}

BUDGET_MAP = {
    "50l_-_1cr":         "50L_1CR",
    "1cr_-_1.5cr":       "1CR_3CR",
    "1.5cr_-_2cr":       "1CR_3CR",
    "2cr_-_2.5cr":       "1CR_3CR",
    "2.5cr+":            "3CR_5CR",
    "budget_not_an_issue": "ABOVE_5CR",
}

STATUS_MAP = {
    "HOT":     "QUALIFIED",
    "VISITED": "QUALIFIED",
    "Intent":  "QUALIFIED",
    "COLD":    "CONTACTED",
    "CP":      "CONTACTED",
}

PROJECT_TYPE_MAP = {
    "residential_":  "RESIDENTIAL",
    "villa":         "RESIDENTIAL",
    "just_exploring": "RESIDENTIAL",
    "commercial":    "COMMERCIAL",
}


def clean_phone(raw):
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    return digits[:15]


def parse_date(month_str, day_str, year=2026):
    try:
        month_num = datetime.strptime(month_str.strip().capitalize(), "%B").month
        return datetime(year, month_num, int(day_str))
    except Exception:
        return None


class Command(BaseCommand):
    help = "Import leads from the Uno Circle Google Sheet into the CRM database."

    def handle(self, *args, **options):
        self.stdout.write("Fetching sheet...")
        try:
            req = urllib.request.Request(SHEET_CSV_URL, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                content = resp.read().decode("utf-8")
        except Exception as e:
            self.stderr.write(f"Failed to fetch sheet: {e}")
            return

        reader = csv.DictReader(io.StringIO(content))
        rows = list(reader)
        self.stdout.write(f"Found {len(rows)} rows.")

        created = skipped = duplicates = 0
        current_month = ""

        for row in rows:
            month = row.get("Month", "").strip()
            if month:
                current_month = month

            sheet_status = (row.get("Status") or "").strip()
            if sheet_status in SKIP_STATUSES:
                skipped += 1
                continue

            name = (row.get("Full Name") or "").strip()
            phone = clean_phone(row.get("Phone No.", ""))
            email = (row.get("Email") or "").strip() or None

            if not name or not phone:
                skipped += 1
                continue

            if Lead.objects.filter(phone=phone).exists():
                duplicates += 1
                continue

            raw_type = (row.get("What type of property are you looking for?") or "").strip().lower()
            project_type = PROJECT_TYPE_MAP.get(raw_type, "RESIDENTIAL")

            raw_budget = (row.get("What is your preffered investment budget?") or "").strip().lower()
            budget = BUDGET_MAP.get(raw_budget, "50L_1CR")

            status = STATUS_MAP.get(sheet_status, "NEW")

            remark = (row.get("Remark") or "").strip()
            plot_size = (row.get("Which plot size are you interested in?") or "").strip()
            notes_parts = []
            if remark:
                notes_parts.append(remark)
            if plot_size:
                notes_parts.append(f"Plot size interest: {plot_size}")
            notes = "\n\n".join(notes_parts)

            lead = Lead(
                name=name,
                phone=phone,
                email=email,
                budget=budget,
                project_type=project_type,
                lead_source="FACEBOOK_ADS",
                status=status,
                notes=notes,
                value_drop_sent=False,
            )

            day_str = row.get("Date", "").strip()
            parsed_date = parse_date(current_month, day_str)

            lead.save()

            if parsed_date:
                Lead.objects.filter(pk=lead.pk).update(created_at=parsed_date)

            created += 1

        self.stdout.write(self.style.SUCCESS(
            f"\nDone. Imported: {created} | Skipped (junk/test): {skipped} | Duplicates ignored: {duplicates}"
        ))
