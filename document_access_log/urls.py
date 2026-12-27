from django.urls import path
from .views import DocumentAccessLogListView

urlpatterns = [
    path('',DocumentAccessLogListView.as_view(),name = 'list-log'),
]