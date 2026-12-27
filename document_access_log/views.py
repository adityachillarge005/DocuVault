from rest_framework.generics import ListAPIView
from .serializers import DocumentAccesssLogSerializer
from .models import DocumentAccessLog
from accounts.permissions import IsAdmin

# Create your views here.
class DocumentAccessLogListView(ListAPIView):
    permission_classes = [IsAdmin]
    queryset = DocumentAccessLog.objects.all().order_by('-accessed_at')
    serializer_class = DocumentAccesssLogSerializer
