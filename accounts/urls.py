from django.urls import path
from .views import RegisterView,UserDetails,LogoutView
from rest_framework_simplejwt.views import(
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns=[
    path('register/',RegisterView.as_view(),name='register'),
    path('login/',TokenObtainPairView.as_view(),name='login'),
    path('token/refresh/',TokenRefreshView.as_view(),name='token_refresh'),
    path('me/',UserDetails.as_view(),name = 'user-details'),
    path('logout/', LogoutView.as_view(), name='logout'),
]