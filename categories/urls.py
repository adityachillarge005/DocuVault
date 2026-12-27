from django.urls import path
from .views import CategoryListCreateView,CategoryRetrieveUpdateDestroy
urlpatterns=[
    path('',CategoryListCreateView.as_view(),name = 'categories'),
    path('<int:pk>/',CategoryRetrieveUpdateDestroy.as_view(),name = 'category-details'),
]