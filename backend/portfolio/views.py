from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import build_content


class ContentView(APIView):
    """Public, read-only: the same JSON the static site consumes."""

    def get(self, request):
        return Response(build_content())
