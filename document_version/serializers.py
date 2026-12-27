from rest_framework import serializers
from .models import DocumentVersion

class DocumentVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentVersion
        fields = '__all__'
        read_only_fields = ['document','created_at','original_filename','version_number','uploaded_by','file_type','extracted_text','file_size']