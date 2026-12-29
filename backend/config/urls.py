from django.conf import settings
from django.contrib import admin
from django.urls import path, re_path
from django.views.static import serve

from portfolio.views import ContentView

admin.site.site_header = "Portfolio admin"
admin.site.site_title = "Portfolio admin"
admin.site.index_title = "Edit what appears on your site"
admin.site.site_url = "/"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/content/", ContentView.as_view(), name="content"),
]

# Local preview: serve the static site from Django. Only explicit public paths are exposed
# (never the backend folder, database or secret key).
if settings.DEBUG:
    root = settings.SITE_ROOT
    urlpatterns += [
        path("", serve, {"path": "index.html", "document_root": root}),
        path("content.json", serve, {"path": "content.json", "document_root": root}),
        re_path(r"^(?P<path>(?:css|js|vendor|assets)/.+)$", serve, {"document_root": root}),
    ]
