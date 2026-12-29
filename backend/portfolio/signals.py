"""Every save/delete in the admin regenerates content.json (once per transaction)."""
from django.db import transaction
from django.db.models.signals import m2m_changed, post_delete, post_save

from .exporter import export_content
from .models import (AircraftType, CaseSection, Category, CompanyItem, Project, Section,
                     SiteSettings, SkillGroup, Stat, TimelineEntry)

MODELS = [AircraftType, CaseSection, Category, CompanyItem, Project, Section, SiteSettings, SkillGroup, Stat, TimelineEntry]
SUSPENDED = False
_pending = False


def _run():
    global _pending
    _pending = False
    export_content()


def schedule(**kwargs):
    global _pending
    if SUSPENDED or _pending:
        return
    _pending = True
    transaction.on_commit(_run)


for m in MODELS:
    post_save.connect(schedule, sender=m, weak=False, dispatch_uid=f"exp-save-{m.__name__}")
    post_delete.connect(schedule, sender=m, weak=False, dispatch_uid=f"exp-del-{m.__name__}")
m2m_changed.connect(schedule, sender=Project.categories.through, weak=False, dispatch_uid="exp-m2m")
