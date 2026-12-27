from rest_framework import serializers
from .models import User
from rest_framework.validators import UniqueValidator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError

class RegisterSerializer(serializers.ModelSerializer):
    confirm_password = serializers.CharField(write_only = True)
    email = serializers.EmailField(
        validators=[
            UniqueValidator(queryset = User.objects.all())
        ]
    )

    class Meta:
        model = User
        fields = ['username','email','password','confirm_password']
        extra_kwargs = {
            'password':{'write_only':True}
        }


    def validate(self,attrs):
        if attrs["password"]!=attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"password":"password does not match"}
            )

        try:
            validate_password(attrs["password"])
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                {"password":list(error.messages)}
            )
        return attrs

    def create(self,validated_data):
        validated_data.pop("confirm_password")

        user = User.objects.create_user(
            username=validated_data["username"],
            email = validated_data["email"],
            password = validated_data["password"],
            role= User.Role.EMPLOYEE
        )

        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id','username','email','role']
        