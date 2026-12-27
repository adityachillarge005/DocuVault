from rest_framework import serializers
from .models import DocumentAccessLog

class DocumentAccesssLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentAccessLog
        fields = '__all__'
        read_only_fields = [
            'id',
            'user',
            'document',
            'action',
            'accessed_at',
            'ip_address',
            'user_agent',
            'status',
            'details'
        ]

        