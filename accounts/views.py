from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from .serializers import RegisterSerializer,UserSerializer
from rest_framework.permissions import AllowAny,IsAuthenticated
from .models import User
from django.shortcuts import get_object_or_404
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
# Create your views here.

class RegisterView(APIView):
    permission_classes = [AllowAny]
    def post(self,request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data,status=status.HTTP_201_CREATED)

        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class UserDetails(APIView):
    permission_classes=[IsAuthenticated]
    def get(self,request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data,status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes=[IsAuthenticated]

    def post(self,request):
        Token = request.data.get('refresh')
        if not Token:
            return Response(
                {
                    "error":"Refresh_token required"
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            refresht = RefreshToken(Token)
            if int(refresht['user_id'])==request.user.id:
                refresht.blacklist()
                return Response(
                            {"message":"Logout successful"},
                            status=status.HTTP_200_OK
                        )
            return Response(
                {"error":"not valid user"},
                status=status.HTTP_403_FORBIDDEN
            )
        except (TokenError,KeyError,ValueError):
            return Response(
                {"error":"Invalid refresh_token"},
                status=status.HTTP_400_BAD_REQUEST
            )
        

        
