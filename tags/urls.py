from django.urls import path
from .views import TagCreateListView,TagRetrieveUpdateDestroyView

urlpatterns=[
    path('',TagCreateListView.as_view(),name = 'Tag-List'),
    path('<int:pk>/',TagRetrieveUpdateDestroyView.as_view(),name = 'Tag-update-delete-retrieve'),
]