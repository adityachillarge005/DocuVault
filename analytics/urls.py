from django.urls import path
from .views import DocumentTotalCount,CategoryDocumentstats,UserActiveDocumentstats,MostUsedDocumentstats,MostDownloadedDocumentstats,MonthBasedDocumentView

urlpatterns = [
    path('summary/', DocumentTotalCount.as_view(), name='analytics-summary'),
    path('category_based/',CategoryDocumentstats.as_view(),name = 'category-analytics'),
    path('user_active/',UserActiveDocumentstats.as_view(),name = 'user-active-count'),
    path('most_viewed/',MostUsedDocumentstats.as_view(),name= 'most-viewed-document'),
    path('most_downloaded/',MostDownloadedDocumentstats.as_view(),name= 'most-downloaded-document'),
    path('monthly_trends/',MonthBasedDocumentView.as_view(),name='monthly-trends'),
]