from rest_framework import serializers
from .models import Categorie

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Categorie
        fields = ['id','name','description','created_at']
        read_only_fields =['id','created_at']