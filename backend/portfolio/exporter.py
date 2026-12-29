import json
import os
import tempfile

from django.conf import settings

from .serializers import build_content


def export_content():
    """Write content.json atomically so the site never reads a half-written file."""
    data = json.loads(json.dumps(build_content()))   # plain dicts/lists
    path = settings.CONTENT_JSON_PATH
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=".content-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, path)
    os.chmod(path, 0o644)
    return path
