from rest_framework.generics import ListCreateAPIView,ListAPIView,RetrieveAPIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from accounts.permissions import IsAdmin,IsEmployee
from .models import Document
from .serializers import DocumentSerializer
from rest_framework.views import APIView
from rest_framework import status
from django.conf import settings
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.parsers import MultiPartParser,FormParser
from document_version.serializers import DocumentVersionSerializer
import os
from rest_framework import serializers
from django.db import transaction
from accounts.models import User
from document_version.models import DocumentVersion
from django.db.models import Max
from django.http import FileResponse
from .utils import extract_document_text
from document_access_log.utils import log_document_access
from django.db.models import Q
from .pagination import DocumentPagination
from django.contrib.postgres.search import (
    SearchQuery,
    SearchRank,
    SearchVector
)
from django.db.models import Max
from django.db.models import OuterRef, Subquery, FloatField


# Create your views here.
from django.db.models import Q
from rest_framework.generics import ListAPIView

class DocumentListView(ListAPIView):
    permission_classes = [IsEmployee]
    serializer_class = DocumentSerializer
    pagination_class = DocumentPagination

    def get_queryset(self):
        documents = Document.objects.filter(is_deleted=False)

        # Search by title or description
        query = self.request.query_params.get('search')

        if query:
            documents = documents.filter(
                Q(title__icontains=query) |
                Q(description__icontains=query)
            )

        # Filter by category ID
        category = self.request.query_params.get('category')

        if category:
            documents = documents.filter(category_id=category)

        file_type = self.request.query_params.get('file_type')
        if file_type:
            documents = documents.filter(
                documentversion__file_type = file_type
            ).distinct()


        ordering = self.request.query_params.get('ordering')
        allowed_fields = ['created_at','title','updated_at']

        if ordering:
            field = ordering.lstrip('-')
            if field in allowed_fields:
                documents = documents.order_by(ordering)
            else:
                documents = documents.order_by('-created_at')
        else:
            documents = documents.order_by('-created_at')



        #full body search

        fulltext = self.request.query_params.get('fulltext')

        if fulltext:
            search_query = SearchQuery(fulltext)

            best_version_rank = DocumentVersion.objects.filter(
                document_id=OuterRef('pk')
            ).annotate(
                search_vector=SearchVector('extracted_text')
            ).filter(
                search_vector=search_query
            ).annotate(
                rank=SearchRank(
                    SearchVector('extracted_text'),
                    search_query
                )
            ).order_by(
                '-rank'
            ).values('rank')[:1]

            documents = documents.annotate(
                rank=Subquery(
                    best_version_rank,
                    output_field=FloatField()
                )
            ).filter(
                rank__isnull=False
            ).order_by(
                '-rank', '-created_at'
            )
        return documents

        

class DeleteDocumentView(APIView):
    permission_classes=[IsEmployee]

    def delete(self,request,id):
        doc = get_object_or_404(Document,id=id,is_deleted = False)
        if request.user.role == User.Role.ADMIN or doc.uploaded_by == request.user:
                doc.is_deleted = True
                doc.deleted_at = timezone.now()
                doc.save()
                return Response(
                    {"message":"Document deletion successful"},
                    status=status.HTTP_200_OK
                )
        return Response(
                {"error":"User doesnt have permission to conduct this action"},
                status=status.HTTP_403_FORBIDDEN
        )    


def _check_upload_limits(user, uploaded_file, check_doc_count=False):
    max_mb = getattr(settings, "MAX_UPLOAD_FILE_SIZE_MB", 5)
    max_bytes = max_mb * 1024 * 1024
    if uploaded_file.size > max_bytes:
        return Response(
            {"error": f"File exceeds the maximum allowed size of {max_mb} MB."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if check_doc_count and user.role != User.Role.ADMIN:
        max_docs = getattr(settings, "MAX_DOCS_PER_USER", 10)
        current_count = Document.objects.filter(
            uploaded_by=user, is_deleted=False
        ).count()
        if current_count >= max_docs:
            return Response(
                {
                    "error": (
                        f"Upload limit reached. Each user can store up to "
                        f"{max_docs} active documents."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
    return None


class DocumentUploadView(APIView):
    permission_classes  = [IsEmployee]
    parser_classes = [MultiPartParser,FormParser]

    def post(self, request):
        serializer = DocumentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        serializer_dv = DocumentVersionSerializer(data=request.data)
        serializer_dv.is_valid(raise_exception=True)

        uploaded_file = serializer_dv.validated_data['file_path']

        original_filename = uploaded_file.name
        file_extension = os.path.splitext(uploaded_file.name)[1].replace('.', '').upper()

        if file_extension not in ['PDF', 'DOCX', 'TXT']:
            raise serializers.ValidationError("Unsupported file type")

        limit_error = _check_upload_limits(request.user, uploaded_file, check_doc_count=True)
        if limit_error:
            return limit_error

        if file_extension == 'TXT':
            file_type = 'TEXT'
        else:
            file_type = file_extension

        file_size = uploaded_file.size

        #extraction

        extracted_text = extract_document_text(uploaded_file,file_type)
        uploaded_file.seek(0)

        with transaction.atomic():

            doc = serializer.save(uploaded_by=request.user)

            version = serializer_dv.save(
                version_number=1,
                uploaded_by=request.user,
                document=doc,
                original_filename=original_filename,
                file_type=file_type,
                file_size=file_size,
                extracted_text = extracted_text
            )

        return Response({
                "message":"Document uploaded successfully",
                "document":DocumentSerializer(doc).data,
                "version":DocumentVersionSerializer(version).data,
                
                },
                status=status.HTTP_201_CREATED
        )

class RetrieveDocumentView(RetrieveAPIView):
    permission_classes = [IsEmployee]
    queryset = Document.objects.filter(is_deleted = False)
    serializer_class = DocumentSerializer

   
    def retrieve(self, request, *args, **kwargs):

        instance = self.get_object()
        serializer = self.get_serializer(instance)

        response = Response(serializer.data)

        log_document_access(
            request=request,
            document=instance,
            action="VIEW",
            status_code=response.status_code,
            details={}
        )

        return response


class DocumentVersionHistoryView(APIView):
    permission_classes = [IsEmployee]

    def get(self,request,id):
        document = get_object_or_404(Document,id=id,is_deleted = False)
        doc = DocumentVersion.objects.filter(document = document).order_by('-version_number')
        return Response(
            {
                "message":"version history retrieved successfully",
                "version_history":DocumentVersionSerializer(doc,many = True).data,
                
            },
            status=status.HTTP_200_OK

        )

    def post(self, request, id):
        with transaction.atomic():

            # Retrieve and lock the parent document
            documents = get_object_or_404(
                Document.objects.select_for_update(),
                id=id,
                is_deleted=False
            )

            # Check whether the user can upload a new version
            if not (
                request.user.role == User.Role.ADMIN
                or request.user == documents.uploaded_by
            ):
                return Response(
                    {"message": "Not authorized to upload a new version"},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Calculate the next version number
            version_data = DocumentVersion.objects.filter(
                document=documents
            ).aggregate(Max('version_number'))

            max_version_number = version_data.get('version_number__max') or 0
            next_version_number = max_version_number + 1

            # Validate uploaded file
            serializer_dv = DocumentVersionSerializer(data=request.data)
            serializer_dv.is_valid(raise_exception=True)

            uploaded_file = serializer_dv.validated_data['file_path']

            original_filename = uploaded_file.name
            file_extension = os.path.splitext(uploaded_file.name)[1].replace('.', '').upper()

            if file_extension not in ['PDF', 'DOCX', 'TXT']:
                raise serializers.ValidationError("Unsupported file type")

            limit_error = _check_upload_limits(request.user, uploaded_file, check_doc_count=False)
            if limit_error:
                return limit_error

            file_type = 'TEXT' if file_extension == 'TXT' else file_extension
            file_size = uploaded_file.size

            extracted_text = extract_document_text(uploaded_file,file_type)
            
            uploaded_file.seek(0)

            # Create the new version
            version = serializer_dv.save(
                version_number=next_version_number,
                uploaded_by=request.user,
                document=documents,
                original_filename=original_filename,
                file_type=file_type,
                file_size=file_size,
                extracted_text = extracted_text
            )

        return Response(
            {
                "message": "New document version uploaded successfully",
                "version": DocumentVersionSerializer(version).data
            },
            status=status.HTTP_201_CREATED
        )

class DownloadDocumentView(APIView):
    permission_classes = [IsEmployee]

    def get(self,request,id,idv):
        document = get_object_or_404(Document,id=id,is_deleted = False)
        versiondoc = get_object_or_404(DocumentVersion,version_number = idv,document = document)
        file = versiondoc.file_path.open('rb')


        response =  FileResponse(
            
                file,
                as_attachment = True,
                filename=versiondoc.original_filename
            
        )

        log_document_access(
                        request=request,
                        document=document,
                        action="DOWNLOAD",
                        status_code=response.status_code,
                        details={"version_number":idv}
                    )

        return response