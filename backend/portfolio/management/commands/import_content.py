"""Load content.json into the database (first-time setup, or reset to the file)."""
import json

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from portfolio import signals
from portfolio.exporter import export_content
from portfolio.models import (AircraftType, CaseSection, Category, CompanyItem, Project, Section,
                              SiteSettings, SkillGroup, Stat, TimelineEntry)


class Command(BaseCommand):
    help = "Import content.json into the database (replaces existing content)."

    def add_arguments(self, parser):
        parser.add_argument("--file", default=str(settings.CONTENT_JSON_PATH))
        parser.add_argument("--yes", action="store_true", help="Don't ask before replacing existing content.")

    @transaction.atomic
    def handle(self, *args, **o):
        if Section.objects.exists() and not o["yes"]:
            self.stderr.write("Database already has content. Re-run with --yes to replace it.")
            return
        d = json.load(open(o["file"], encoding="utf-8"))
        signals.SUSPENDED = True
        try:
            for m in (CaseSection, Project, Category, AircraftType, CompanyItem, TimelineEntry, SkillGroup, Stat, Section, SiteSettings):
                m.objects.all().delete()
            SiteSettings(**d["settings"]).save()
            for s in d["sections"]:
                Section.objects.create(**s)
            for s in d["stats"]:
                Stat.objects.create(**s)
            for i, g in enumerate(d["skills"]):
                SkillGroup.objects.create(name=g["group"], items=", ".join(g["items"]), order=i + 1)
            for t in d["timeline"]:
                TimelineEntry.objects.create(when=t["when"], title=t["title"], org=t["org"], points="\n".join(t["points"]), order=t["order"], visible=t["visible"])
            for company, groups in d["company_items"].items():
                for group, items in groups.items():
                    for i, it in enumerate(items):
                        CompanyItem.objects.create(company=company, group=group, title=it["title"], description=it.get("description", ""), status=it.get("status", ""), order=i + 1)
            cats = {}
            for i, c in enumerate(d["categories"]):
                cats[c["slug"]] = Category.objects.create(slug=c["slug"], label=c["label"], order=i + 1)
            for p in d["projects"]:
                case = p.get("case") or {}
                proj = Project.objects.create(
                    name=p["name"], org=p["org"], description=p["description"], tags=", ".join(p["tags"]),
                    repo_url=p["repo_url"], site_url=p["site_url"], featured=p["featured"], flow=" > ".join(p.get("flow", [])), visible=p["visible"], order=p["order"],
                    case_summary=case.get("summary", ""), case_stack=", ".join(case.get("stack", [])))
                proj.categories.set([cats[c] for c in p["categories"]])
                for i, s in enumerate(case.get("sections", [])):
                    CaseSection.objects.create(project=proj, heading=s["heading"], text=s["text"], order=i + 1)
            for a in d["fleet"]:
                AircraftType.objects.create(**a)
        finally:
            signals.SUSPENDED = False
        self.stdout.write(self.style.SUCCESS("Imported content.json"))
