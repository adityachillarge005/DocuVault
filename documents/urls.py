from django.urls import path
from .views import DocumentListView,DeleteDocumentView,DocumentUploadView,RetrieveDocumentView,DocumentVersionHistoryView,DownloadDocumentView
from document_tags.views import TagAssignmentView
urlpatterns = [
    path('', DocumentListView.as_view(), name="list-document"),
    path('delete/<int:id>/', DeleteDocumentView.as_view(), name="delete-document"),
    path('upload/', DocumentUploadView.as_view(), name="upload-document"),
    path('<int:pk>/',RetrieveDocumentView.as_view(),name = "retrieve-document"),
    path('<int:id>/versions/',DocumentVersionHistoryView.as_view(),name = "version-history"),
    path('<int:id>/versions/<int:idv>/download/',DownloadDocumentView.as_view(),name='download-document-version'),
    path('<int:id>/tags/',TagAssignmentView.as_view(),name='document-tags'),
    path('<int:id>/tags/<int:tag_id>/',TagAssignmentView.as_view(),name='document-tag-delete'),
]