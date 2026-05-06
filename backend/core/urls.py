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
    path('api/accept-invitation/', views.accept_staff_invitation),
    path('api/create-invitation/', views.create_staff_invitation),
    path('api/make-staff/', views.make_user_staff),
    path('api/branches/', views.list_branches),
    path('api/games/', views.list_games),
    path('api/games/suggestions/', views.suggest_similar_games),
    path('api/games/rating/', views.rate_game),
    path('api/games/<int:game_id>/ratings/', views.list_game_ratings),
    path('api/tournaments/', views.list_tournaments),
    path('api/tournaments/join/', views.join_tournament),
    path('api/tournaments/leave/', views.leave_tournament),
    path('api/admin/tournaments/', views.admin_list_tournaments),
    path('api/admin/tournaments/create/', views.create_tournament),
    path('api/admin/tournaments/<int:tournament_id>/close/', views.close_registration),
    path('api/admin/tournaments/<int:tournament_id>/matches/', views.list_tournament_matches),
    path('api/admin/tournaments/<int:tournament_id>/complete/', views.complete_tournament),
    path('api/admin/tournaments/<int:tournament_id>/archive/', views.archive_tournament),
    path('api/admin/tournaments/<int:tournament_id>/matches/<int:match_id>/result/', views.record_match_result),
    path('api/admin/tournaments/reports/', views.tournament_reports),
    path('api/loyalty/<int:user_id>/', views.get_loyalty_profile),
    path('api/admin/customers/', views.list_customers),
    path('api/admin/customers/clear-balance/', views.clear_customer_balance),
    path('api/tables/', views.list_tables_by_branch),
    path('api/time-slots/', views.list_valid_time_slots),
    path('api/available-slots/', views.list_available_slots),
    path('api/reservation-conflict/', views.validate_reservation_conflict),
    path('api/sessions/', views.create_session_and_book_slot),
    path('api/reservations/', views.create_reservation),
    path('api/my-reservations/', views.list_customer_reservations),
    path('api/admin/reservations/', views.list_admin_reservations),
    path('api/reservations/delete/', views.delete_reservation),
    path('api/game-copies/', views.list_game_copies_by_branch),
    path('api/admin/game-copies/', views.list_all_game_copies),
    path('api/session-game-copies/', views.attach_game_copy_to_session),
    path('api/session-games/available/', views.list_available_games_for_session),
    path('api/session-games/reserve/', views.reserve_game_for_session),
    path('api/session-game-copies/<int:session_id>/', views.list_session_game_copies),
    path('api/game-copies/state/', views.update_game_copy_state),
    path('api/sessions/status/', views.update_session_status),
    path('api/checkout/bills/', views.list_session_bills),
    path('api/checkout/incidents/', views.list_incidents),
    path('api/checkout/bill/<int:session_id>/', views.get_session_bill),
    path('api/checkout/calculate/<int:session_id>/', views.calculate_session_bill),
    path('api/checkout/incident/', views.add_incident),
    path('api/checkout/incident/delete/', views.delete_incident),
    path('api/checkout/fees/', views.update_session_fees),
    path('api/checkout/apply/', views.apply_calculated_session_bill),
    path('api/nutrition/', views.list_nutrition_items),
    path('api/nutrition/food/', views.filter_food_items),
    path('api/nutrition/beverage/', views.filter_beverage_items),
    path('api/orders/', views.create_order),
    path('api/orders/user/', views.list_user_orders),
    path('api/orders/items/', views.add_order_item),
    path('api/orders/availability/', views.update_nutrition_availability),
    path('api/orders/<int:order_id>/', views.get_order_details),
    path('api/orders/<int:order_id>/calculate/', views.calculate_order_total),
    path('api/orders/total/', views.update_order_total),
    path('api/employees/', views.list_employees),
    path('api/employees/candidates/', views.list_employee_candidates),
    path('api/employees/<int:user_id>/', views.get_employee_profile),
    path('api/employees/<int:user_id>/profile/', views.update_employee_profile),
    path('api/employees/shifts/', views.add_employee_shift),
    path('api/employees/shifts/update/', views.update_employee_shift),
    path('api/employees/shifts/delete/', views.delete_employee_shift),
    path('api/employees/remove/', views.remove_employee),
    path('api/employees/notifications/', views.list_notifications),
    path('api/employees/notifications/create/', views.create_notification),
    path('api/employees/notifications/read/', views.mark_notification_read),
    path('api/employees/notifications/delete/', views.delete_notification),
]
