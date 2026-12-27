
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from documents.models import Document
from accounts.permissions import IsEmployee
from django.shortcuts import get_object_or_404
from accounts.models import User
from .serializers import DocumentTagAssignmentSerializer, DocumentTagSerializer
from .models import DocumentTag
from django.db import transaction
from rest_framework.generics import ListAPIView,DestroyAPIView
from django.shortcuts import get_object_or_404

class TagAssignmentView(APIView):
    permission_classes = [IsEmployee]

    def get(self,request,id):
        document = get_object_or_404(Document,id=id,is_deleted = False)
        document_tag = DocumentTag.objects.filter(document=document)
        serializer = DocumentTagSerializer(document_tag,many = True)
        return Response(
            serializer.data,status=status.HTTP_200_OK
        )
          

    def post(self, request, id):
        document = get_object_or_404(
            Document,
            id=id,
            is_deleted=False
        )

        if not (
            request.user.role == User.Role.ADMIN
            or request.user == document.uploaded_by
        ):
            return Response(
                {"error": "User does not have permission"},
                status=status.HTTP_403_FORBIDDEN
            )

        tag_serializer = DocumentTagAssignmentSerializer(data=request.data)
        tag_serializer.is_valid(raise_exception=True)

        tags = tag_serializer.validated_data['tags']

        with transaction.atomic():
            for tag in tags:
                DocumentTag.objects.get_or_create(
                    document=document,
                    tag=tag
                )

        associations = DocumentTag.objects.filter(
            document=document
        ).select_related('tag')

        serializer = DocumentTagSerializer(associations, many=True)

        return Response(
            {
                "message": "Tags assigned successfully",
                "tags": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, id, tag_id):
        document = get_object_or_404(
            Document,
            id=id,
            is_deleted=False
        )

        if (
            request.user.role != User.Role.ADMIN
            and request.user != document.uploaded_by
        ):
            return Response(
                {"error": "User does not have permission"},
                status=status.HTTP_403_FORBIDDEN
            )

        association = get_object_or_404(
            DocumentTag,
            document=document,
            tag_id=tag_id
        )

        association.delete()

        return Response(
            {"message": "Tag removed from document successfully"},
            status=status.HTTP_200_OK
        )


    
    