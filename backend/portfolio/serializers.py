"""DRF serializers that produce the exact JSON shape the website reads (content.json)."""
from rest_framework import serializers

from .models import (AircraftType, Category, CompanyItem, Project, Section, SiteSettings,
                     SkillGroup, Stat, TimelineEntry, split_lines, split_list)


class SettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        exclude = ["id"]


class SectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Section
        exclude = ["id"]


class StatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stat
        fields = ["value", "suffix", "decimals", "label", "order", "visible"]


class SkillSerializer(serializers.ModelSerializer):
    group = serializers.CharField(source="name")
    items = serializers.SerializerMethodField()

    class Meta:
        model = SkillGroup
        fields = ["group", "items"]

    def get_items(self, o):
        return split_list(o.items)


class TimelineSerializer(serializers.ModelSerializer):
    points = serializers.SerializerMethodField()

    class Meta:
        model = TimelineEntry
        fields = ["when", "title", "org", "points", "order", "visible"]

    def get_points(self, o):
        return split_lines(o.points)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["slug", "label"]


class ProjectSerializer(serializers.ModelSerializer):
    categories = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")
    tags = serializers.SerializerMethodField()
    description = serializers.CharField()
    case = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ["name", "org", "description", "categories", "tags", "repo_url", "site_url", "featured", "visible", "order", "flow", "case"]

    flow = serializers.SerializerMethodField()

    def get_flow(self, o):
        return [x.strip() for x in o.flow.split(">") if x.strip()][:5]

    def get_tags(self, o):
        return split_list(o.tags)

    def get_case(self, o):
        secs = [{"heading": s.heading, "text": s.text} for s in o.case_sections.all()]
        if not (o.case_summary or secs):
            return None
        return {"summary": o.case_summary, "sections": secs, "stack": split_list(o.case_stack)}


class AircraftSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircraftType
        fields = ["key", "name", "maker", "length_m", "span_m", "engines", "note", "order", "visible"]


def build_content():
    """Assemble everything the front end needs."""
    settings = SiteSettings.objects.first()
    items = {}
    for c in CompanyItem.objects.all():
        d = {"title": c.title}
        if c.description:
            d["description"] = c.description
        if c.status:
            d["status"] = c.status
        items.setdefault(c.company, {}).setdefault(c.group, []).append(d)
    projects = Project.objects.prefetch_related("categories", "case_sections")
    return {
        "settings": SettingsSerializer(settings).data if settings else {},
        "sections": SectionSerializer(Section.objects.all(), many=True).data,
        "stats": StatSerializer(Stat.objects.all(), many=True).data,
        "skills": SkillSerializer(SkillGroup.objects.all(), many=True).data,
        "company_items": items,
        "timeline": TimelineSerializer(TimelineEntry.objects.all(), many=True).data,
        "categories": CategorySerializer(Category.objects.all(), many=True).data,
        "projects": ProjectSerializer(projects, many=True).data,
        "fleet": AircraftSerializer(AircraftType.objects.all(), many=True).data,
    }
