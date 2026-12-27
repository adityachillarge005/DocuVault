from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User
# Register your models here.

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets =     UserAdmin.fieldsets + (
        ("Docuvault Role",{"fields":("role" ,)}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (None,{"fields":("role",)}),
    )

    list_display = UserAdmin.list_display+("role",)