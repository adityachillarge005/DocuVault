from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count
from document_access_log.models import DocumentAccessLog
from django.db.models.functions import TruncMonth


from documents.models import Document

# Create your views here.

class DocumentTotalCount(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        doc_count = Document.objects.filter(is_deleted=False).count()
        return Response(
            {"total_documents are":doc_count},
            status=status.HTTP_200_OK
        )

class CategoryDocumentstats(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        category_count = Document.objects.filter(
            is_deleted = False
        ).values(
            'category__name'
        ).annotate(
            doc_count = Count('id')
        )

        return Response(
            {"category_based_count":category_count},
            status=status.HTTP_200_OK
        )


class UserActiveDocumentstats(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        user_active_count = Document.objects.filter(
            is_deleted = False
        ).values(
            'uploaded_by__username'
        ).annotate(
            active_count = Count('id')
        ).order_by('-active_count')

        return Response(
            {"user_active_based_count":user_active_count},
            status=status.HTTP_200_OK
        )

class MostUsedDocumentstats(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        most_viewed_doc = DocumentAccessLog.objects.filter(
            action = 'VIEW'
        ).values(
            'document_id', 'document__title'
        ).annotate(
            view_count = Count('id')
        ).order_by('-view_count')

        return Response(
            {"document_view_based_count":most_viewed_doc},
            status=status.HTTP_200_OK
        )

class MostDownloadedDocumentstats(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        most_downloaded_doc = DocumentAccessLog.objects.filter(
            action = 'DOWNLOAD'
        ).values(
            'document_id', 'document__title'
        ).annotate(
            download_count = Count('id')
        ).order_by('-download_count')

        return Response(
            {"document_download_based_count":most_downloaded_doc},
            status=status.HTTP_200_OK
        )

class MonthBasedDocumentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self,request):
        monthly_trend = Document.objects.filter(
            is_deleted=False
            ).annotate(
                month=TruncMonth('created_at')
            ).values(
                'month'
            ).annotate(
                total=Count('id')
            ).order_by('month')

        return Response(
            {"monthly_trends_documents":monthly_trend},
            status=status.HTTP_200_OK
        )