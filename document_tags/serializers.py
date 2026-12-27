from tags.models import Tag
from rest_framework import serializers
from .models import DocumentTag

class DocumentTagSerializer(serializers.ModelSerializer):
    tag_name = serializers.CharField(
        source='tag.name',
        read_only=True
    )

    class Meta:
        model = DocumentTag
        fields = '__all__'
        read_only_fields = ['id', 'created_at']


class DocumentTagAssignmentSerializer(serializers.Serializer):
    tags = serializers.PrimaryKeyRelatedField(
        queryset = Tag.objects.all(),
        many = True
    )