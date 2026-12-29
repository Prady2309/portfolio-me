import re

from django.core.validators import RegexValidator
from django.db import models

HEX = RegexValidator(r"^#[0-9a-fA-F]{6}$", "Use a hex colour like #d9730d")


def split_lines(text):
    """One item per line (blank lines ignored)."""
    return [l.strip() for l in (text or "").splitlines() if l.strip()]


def split_list(text):
    """Items separated by commas or new lines."""
    return [p.strip() for p in re.split(r"[,\n]", text or "") if p.strip()]


class Singleton(models.Model):
    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):  # never delete the single settings row
        pass


class SiteSettings(Singleton):
    name = models.CharField(max_length=80, default="Pradeep Rajeshkumar")
    role = models.CharField(max_length=120, default="Data Engineer & AI Systems Developer")
    location = models.CharField(max_length=80, default="Sydney, Australia")
    email = models.EmailField()
    github = models.URLField(blank=True)
    linkedin = models.URLField(blank=True, help_text="Leave empty to hide the LinkedIn button.")
    energxiq_url = models.URLField(blank=True)
    altimis_url = models.URLField(blank=True)
    meta_description = models.TextField(blank=True, help_text="Shown in Google results and link previews.")
    footer_note = models.CharField(max_length=120, blank=True)
    accent_day = models.CharField("Accent colour (day)", max_length=7, default="#d9730d", validators=[HEX])
    accent_night = models.CharField("Accent colour (night)", max_length=7, default="#ffb454", validators=[HEX])
    default_theme = models.CharField(max_length=5, default="auto", choices=[("auto", "Follow visitor's device"), ("day", "Always start in day (sun)"), ("night", "Always start at night (moon)")])
    show_telemetry = models.BooleanField(default=True, help_text="The small solar-tracker readout on the hero.")

    class Meta:
        verbose_name = verbose_name_plural = "Site settings"

    def __str__(self):
        return "Site settings"


class Section(models.Model):
    KEYS = [
        ("hero", "Hero (top of page)"), ("about", "About"), ("energxiq", "EnergXIQ"), ("altimis", "Altimis"),
        ("experience", "Experience & education"), ("projects", "Projects"), ("research", "Research"),
        ("aviation", "Aviation"), ("trek", "Trekking"), ("food", "Food"), ("contact", "Contact"),
    ]
    key = models.CharField(max_length=20, choices=KEYS, unique=True)
    visible = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=100, help_text="Lower numbers appear first. The 3D camera follows this order.")
    nav_label = models.CharField(max_length=30, blank=True, help_text="Label in the side progress rail.")
    epoch = models.CharField(max_length=80, blank=True, help_text="Small 'era' line, e.g. 'Wings · 1903 onwards'.")
    kicker = models.CharField(max_length=100, blank=True, help_text="Small label above the title.")
    title = models.CharField(max_length=200, blank=True, help_text="Wrap words in *stars* to colour them with the accent.")
    body = models.TextField(blank=True, help_text="Separate paragraphs with a blank line. Links: [text](https://...)")
    muted = models.TextField(blank=True, help_text="Smaller grey text under the body. Links work here too.")
    link_label = models.CharField(max_length=100, blank=True)
    link_url = models.URLField(blank=True)
    metrics = models.TextField(blank=True, help_text="Optional stat tiles, one per line as  value|label  (e.g. 92.6%|sensitivity).")

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.get_key_display()


class Stat(models.Model):
    value = models.FloatField()
    suffix = models.CharField(max_length=12, blank=True, help_text="e.g. +  or  GW")
    decimals = models.PositiveSmallIntegerField(default=0)
    label = models.CharField(max_length=100)
    order = models.PositiveIntegerField(default=100)
    visible = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.value:g}{self.suffix} {self.label}"


class SkillGroup(models.Model):
    name = models.CharField(max_length=60)
    items = models.TextField(help_text="Comma-separated or one per line.")
    order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class TimelineEntry(models.Model):
    when = models.CharField(max_length=40, help_text="e.g. Jun 2026 – Present")
    title = models.CharField(max_length=140)
    org = models.CharField(max_length=140, blank=True)
    points = models.TextField(blank=True, help_text="One bullet per line.")
    order = models.PositiveIntegerField(default=100)
    visible = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name_plural = "timeline entries"

    def __str__(self):
        return f"{self.when} · {self.title}"


class CompanyItem(models.Model):
    COMPANY = [("energxiq", "EnergXIQ"), ("altimis", "Altimis")]
    GROUP = [("capability", "Capability"), ("module", "Platform module"), ("service", "Service"), ("product", "Product"), ("focus", "Focus-area tag")]
    company = models.CharField(max_length=10, choices=COMPANY)
    group = models.CharField(max_length=12, choices=GROUP)
    title = models.CharField(max_length=80)
    description = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=30, blank=True, help_text="Products only, e.g. 'Core built'.")
    order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["company", "group", "order", "id"]

    def __str__(self):
        return f"{self.get_company_display()} · {self.title}"


class Category(models.Model):
    slug = models.SlugField(unique=True)
    label = models.CharField(max_length=40)
    order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["order", "id"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.label


class Project(models.Model):
    name = models.CharField(max_length=120)
    org = models.CharField("Context", max_length=120, blank=True, help_text="e.g. 'Personal project' or 'Jakson Green · work project'.")
    description = models.TextField()
    categories = models.ManyToManyField(Category, blank=True)
    tags = models.TextField(blank=True, help_text="Tech tags, comma-separated.")
    repo_url = models.URLField("Public GitHub repo", blank=True, help_text="Leave empty for private projects.")
    site_url = models.URLField("External link", blank=True, help_text="e.g. https://www.energxiq.com/services")
    featured = models.BooleanField(default=False, help_text="Shown as a wider card.")
    visible = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=100)
    flow = models.CharField("Mini diagram", max_length=200, blank=True, help_text="Steps of the little animated diagram on the card, separated by '>'. Example: Sensors > MQTT > Database > Dashboard (max 5 steps).")
    case_summary = models.TextField(blank=True, help_text="Fill this (and the sections below) to add a 'Read case study' button. Describe the design only. Never paste private code or secrets.")
    case_stack = models.TextField(blank=True, help_text="Case-study tech list, comma-separated.")

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class CaseSection(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="case_sections")
    heading = models.CharField(max_length=80)
    text = models.TextField()
    order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["order", "id"]


class AircraftType(models.Model):
    TYPES = [("b747", "Boeing 747"), ("a380", "Airbus A380"), ("b777", "Boeing 777"), ("b787", "Boeing 787"), ("a350", "Airbus A350")]
    key = models.CharField("3D model", max_length=4, choices=TYPES, unique=True)
    name = models.CharField(max_length=60)
    maker = models.CharField(max_length=30, blank=True)
    length_m = models.FloatField()
    span_m = models.FloatField()
    engines = models.PositiveSmallIntegerField()
    note = models.CharField(max_length=200, blank=True)
    order = models.PositiveIntegerField(default=100)
    visible = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "aircraft"

    def __str__(self):
        return self.name
