from rest_framework import serializers
from .models import Document

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ['id','title','description','uploaded_by','category','created_at','updated_at']
        read_only_fields = ['uploaded_by','created_at','updated_at']