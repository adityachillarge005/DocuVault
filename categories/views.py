from rest_framework.generics import ListCreateAPIView,RetrieveUpdateDestroyAPIView
from accounts.permissions import IsAdmin,IsEmployee
from .models import Categorie
from .serializers import CategorySerializer


# Create your views here.

class CategoryListCreateView(ListCreateAPIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsEmployee()]
        return [IsAdmin()]
    queryset = Categorie.objects.all()
    serializer_class = CategorySerializer


class CategoryRetrieveUpdateDestroy(RetrieveUpdateDestroyAPIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsEmployee()]
        return [IsAdmin()]
    queryset = Categorie.objects.all()
    serializer_class = CategorySerializer

