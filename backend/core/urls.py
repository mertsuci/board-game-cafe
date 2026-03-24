"""
URL configuration for core project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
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
from django.urls import path

from core import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/register/', views.register_user),
    path('api/login/', views.login_user),
    path('api/reservations/available-slots/', views.list_available_slots),
    path('api/reservations/create/', views.create_reservation),
    path('api/reservations/delete/', views.delete_reservation),
    path('api/checkout/session/<int:session_id>/bill/', views.get_session_bill),
    path('api/checkout/incidents/add/', views.add_incident),
    path('api/checkout/session/fees/update/', views.update_session_fees),
    path('api/nutrition/items/', views.list_nutrition_items),
    path('api/nutrition/food/filter/', views.filter_food_items),
    path('api/nutrition/orders/create/', views.create_order),
    path('api/nutrition/orders/items/add/', views.add_order_item),
    path('api/nutrition/items/availability/update/', views.update_nutrition_availability),
]
