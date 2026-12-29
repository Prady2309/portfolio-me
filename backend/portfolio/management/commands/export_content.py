from django.core.management.base import BaseCommand

from portfolio.exporter import export_content


class Command(BaseCommand):
    help = "Rewrite content.json from the database."

    def handle(self, *args, **o):
        self.stdout.write(self.style.SUCCESS(f"Wrote {export_content()}"))
