"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView, TemplateView

urlpatterns = [
    # Existing backend & admin routes (preserved unchanged)
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/categories/', include('categories.urls')),
    path('api/documents/', include("documents.urls")),
    path('api/accesslog/', include("document_access_log.urls")),
    path('api/tags/', include("tags.urls")),
    path('api/analytics/', include("analytics.urls")),

    # Frontend template routes
    path('', RedirectView.as_view(url='/dashboard/', permanent=False), name='frontend-home'),
    path('login/', TemplateView.as_view(template_name='login.html'), name='frontend-login'),
    path('register/', TemplateView.as_view(template_name='register.html'), name='frontend-register'),
    path('dashboard/', TemplateView.as_view(template_name='dashboard.html'), name='frontend-dashboard'),
    path('documents/', TemplateView.as_view(template_name='documents.html'), name='frontend-documents'),
    path('documents/upload/', TemplateView.as_view(template_name='upload.html'), name='frontend-upload'),
    path('documents/<int:id>/', TemplateView.as_view(template_name='document_detail.html'), name='frontend-document-detail'),
    path('categories/', TemplateView.as_view(template_name='categories.html'), name='frontend-categories'),
    path('tags/', TemplateView.as_view(template_name='tags.html'), name='frontend-tags'),
    path('analytics/', TemplateView.as_view(template_name='analytics.html'), name='frontend-analytics'),
    path('admin-panel/', TemplateView.as_view(template_name='admin_panel.html'), name='frontend-admin-panel'),
]
