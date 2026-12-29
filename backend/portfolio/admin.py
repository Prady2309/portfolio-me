from django import forms
from django.contrib import admin, messages

from .exporter import export_content
from .models import (AircraftType, CaseSection, Category, CompanyItem, Project, Section,
                     SiteSettings, SkillGroup, Stat, TimelineEntry)


class ColorInput(forms.TextInput):
    input_type = "color"


@admin.action(description="Publish now (rewrite content.json)")
def publish(modeladmin, request, queryset):
    path = export_content()
    messages.success(request, f"Wrote {path}")


class OrderedAdmin(admin.ModelAdmin):
    actions = [publish]


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    fieldsets = [
        ("You", {"fields": ["name", "role", "location", "email", "github", "linkedin", "energxiq_url", "altimis_url"]}),
        ("Look & feel", {"fields": ["accent_day", "accent_night", "default_theme", "show_telemetry"]}),
        ("Search & footer", {"fields": ["meta_description", "footer_note"]}),
    ]
    actions = [publish]

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if db_field.name in ("accent_day", "accent_night"):
            kwargs["widget"] = ColorInput(attrs={"style": "width:80px;height:34px;padding:0"})
        return super().formfield_for_dbfield(db_field, request, **kwargs)

    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        obj = SiteSettings.objects.first()          # go straight to the one row
        if obj:
            from django.shortcuts import redirect
            return redirect(f"{request.path}{obj.pk}/change/")
        return super().changelist_view(request, extra_context)


@admin.register(Section)
class SectionAdmin(OrderedAdmin):
    list_display = ["__str__", "order", "visible", "title", "epoch"]
    list_editable = ["order", "visible"]
    fieldsets = [
        ("Placement", {"fields": ["key", "visible", "order", "nav_label", "epoch"]}),
        ("Text", {"fields": ["kicker", "title", "body", "muted"]}),
        ("Link & tiles (optional)", {"fields": ["link_label", "link_url", "metrics"]}),
    ]


@admin.register(Stat)
class StatAdmin(OrderedAdmin):
    list_display = ["__str__", "order", "visible"]
    list_editable = ["order", "visible"]


@admin.register(SkillGroup)
class SkillGroupAdmin(OrderedAdmin):
    list_display = ["name", "order"]
    list_editable = ["order"]


@admin.register(TimelineEntry)
class TimelineAdmin(OrderedAdmin):
    list_display = ["when", "title", "org", "order", "visible"]
    list_editable = ["order", "visible"]


@admin.register(CompanyItem)
class CompanyItemAdmin(OrderedAdmin):
    list_display = ["title", "company", "group", "status", "order"]
    list_filter = ["company", "group"]
    list_editable = ["order"]
    search_fields = ["title", "description"]


@admin.register(Category)
class CategoryAdmin(OrderedAdmin):
    list_display = ["label", "slug", "order"]
    list_editable = ["order"]
    prepopulated_fields = {"slug": ["label"]}


class CaseSectionInline(admin.StackedInline):
    model = CaseSection
    extra = 0


@admin.register(Project)
class ProjectAdmin(OrderedAdmin):
    list_display = ["name", "org", "repo_visibility", "order", "visible", "featured"]
    list_editable = ["order", "visible", "featured"]
    list_filter = ["visible", "featured", "categories"]
    search_fields = ["name", "description", "tags"]
    filter_horizontal = ["categories"]
    inlines = [CaseSectionInline]
    fieldsets = [
        (None, {"fields": ["name", "org", "description", "categories", "tags"]}),
        ("Links", {"fields": ["repo_url", "site_url"]}),
        ("Display", {"fields": ["flow", "visible", "featured", "order"]}),
        ("Case study (optional)", {"fields": ["case_summary", "case_stack"], "description": "Add sections below. Describe the design only: no private code, hostnames or secrets."}),
    ]

    @admin.display(description="Code")
    def repo_visibility(self, obj):
        return "Public repo" if obj.repo_url else "Private"


@admin.register(AircraftType)
class AircraftAdmin(OrderedAdmin):
    list_display = ["name", "key", "length_m", "span_m", "engines", "order", "visible"]
    list_editable = ["order", "visible"]
