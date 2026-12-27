from rest_framework.generics import ListCreateAPIView,RetrieveUpdateDestroyAPIView
from .models import Tag
from .serializers import TagSerializer
from accounts.permissions import IsAdmin,IsEmployee


# Create your views here.
class TagCreateListView(ListCreateAPIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsEmployee()]
        return [IsAdmin()]
    queryset = Tag.objects.all()
    serializer_class = TagSerializer



class TagRetrieveUpdateDestroyView(RetrieveUpdateDestroyAPIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsEmployee()]
        return [IsAdmin()]

    queryset = Tag.objects.all()
    serializer_class = TagSerializer