import json
from datetime import datetime, timedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.reservation_repo import ReservationRepository
from core.repositories.customer_repo import CustomerRepository


@csrf_exempt
def list_tables_by_branch(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    branch_id = request.GET.get("branch_id")
    if not branch_id:
        return JsonResponse({"error": "branch_id is required"}, status=400)

    try:
        slot_date = request.GET.get("date")
        start_hour = request.GET.get("start_hour")
        end_hour = request.GET.get("end_hour")
        party_size = request.GET.get("party_size")

        if slot_date and start_hour and end_hour:
            rows = ReservationRepository.list_available_tables(
                branch_id,
                slot_date=slot_date,
                start_hour=start_hour,
                end_hour=end_hour,
                party_size=int(party_size) if party_size else None,
            )
        else:
            rows = ReservationRepository.list_tables_by_branch(branch_id)
        return JsonResponse({"tables": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_valid_time_slots(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    slot_date = request.GET.get("date")
    try:
        rows = ReservationRepository.list_valid_time_slots(slot_date)
        return JsonResponse({"time_slots": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_available_slots(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    branch_id = request.GET.get("branch_id")
    slot_date = request.GET.get("date")

    if not branch_id or not slot_date:
        return JsonResponse({"error": "branch_id and date are required"}, status=400)

    try:
        rows = ReservationRepository.list_available_slots(branch_id, slot_date)
        return JsonResponse({"slots": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def validate_reservation_conflict(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    branch_id = request.GET.get("branch_id")
    table_id = request.GET.get("table_id")
    slot_date = request.GET.get("date")
    start_hour = request.GET.get("start_hour")
    end_hour = request.GET.get("end_hour")

    if not all([branch_id, table_id, slot_date, start_hour, end_hour]):
        return JsonResponse({"error": "branch_id, table_id, date, start_hour, end_hour are required"}, status=400)

    try:
        has_conflict = ReservationRepository.validate_reservation_conflict(
            branch_id,
            table_id,
            slot_date,
            start_hour,
            end_hour,
        )
        return JsonResponse({"has_conflict": has_conflict}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def create_session_and_book_slot(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        customer_id = data.get("customer_id")
        branch_id = data.get("branch_id")
        table_id = data.get("table_id")
        slot_date = data.get("date")
        start_hour = data.get("start_hour")
        end_hour = data.get("end_hour")
        number_of_people = data.get("number_of_people", 1)
        table_fee = data.get("table_fee", 0)
        food_drink_fee = data.get("food_beverage_fee", data.get("food_drink_fee", 0))
        damage_fee = data.get("damage_fee", 0)
        preferred_game_id = data.get("preferred_game_id")
        suggested_game_id = data.get("suggested_game_id")

        if not all([customer_id, branch_id, table_id, slot_date, start_hour, end_hour]):
            return JsonResponse({"error": "customer_id, branch_id, table_id, date, start_hour, end_hour are required"}, status=400)

        has_conflict = ReservationRepository.validate_reservation_conflict(
            branch_id,
            table_id,
            slot_date,
            start_hour,
            end_hour,
        )
        if has_conflict:
            return JsonResponse({"error": "Selected slot is not available"}, status=409)

        customer_conflict = ReservationRepository.validate_customer_reservation_conflict(
            customer_id,
            slot_date,
            start_hour,
            end_hour,
        )
        if customer_conflict:
            return JsonResponse({"error": "Customer already has a reservation in this time range"}, status=409)

        active_reservation_count = ReservationRepository.count_active_reservations(customer_id)
        if active_reservation_count >= 6:
            return JsonResponse({"error": "Customer has reached the maximum of 6 active reservations"}, status=409)

        max_days = CustomerRepository.get_reservation_window_days(customer_id)
        requested_date = datetime.strptime(slot_date, "%Y-%m-%d").date()
        if requested_date > datetime.now().date() + timedelta(days=max_days):
            return JsonResponse(
                {
                    "error": f"Your current tier allows reservations up to {max_days} days ahead. Upgrade your tier to book further in advance."
                },
                status=409,
            )

        available_tables = ReservationRepository.list_available_tables(
            branch_id,
            slot_date=slot_date,
            start_hour=start_hour,
            end_hour=end_hour,
            party_size=number_of_people,
        )
        if not any(
            int(row["table_id"]) == int(table_id)
            for row in available_tables
        ):
            return JsonResponse({"error": "Selected table does not match availability or capacity requirements"}, status=409)

        target_game_id = suggested_game_id or preferred_game_id
        if target_game_id is not None:
            game_available = ReservationRepository.slot_has_game_availability(
                branch_id,
                target_game_id,
                slot_date,
                start_hour,
                end_hour,
            )
            if not game_available and preferred_game_id:
                from core.repositories.game_repo import GameRepository

                suggestions = GameRepository.suggest_similar_games(preferred_game_id, branch_id)
                return JsonResponse(
                    {
                        "error": "Preferred game is not currently available in this branch",
                        "suggestions": suggestions,
                    },
                    status=409,
                )

        ReservationRepository.create_time_slot(
            start_hour=start_hour,
            end_hour=end_hour,
            slot_date=slot_date,
            branch_id=branch_id,
            table_id=table_id,
            customer_id=customer_id,
            number_of_people=number_of_people,
        )

        session_id = ReservationRepository.create_session(
            table_fee=table_fee,
            food_drink_fee=food_drink_fee,
            damage_fee=damage_fee,
        )
        ReservationRepository.book_session_slot(session_id, slot_date, start_hour, end_hour, branch_id, table_id)
        ReservationRepository.create_reservation(customer_id, session_id, number_of_people)

        if target_game_id is not None:
            ReservationRepository.attach_first_available_game_copy(session_id, branch_id, target_game_id)

        CustomerRepository.add_loyalty_points(
            customer_id,
            CustomerRepository.RESERVATION_POINTS,
            "Reservation Created",
            f"Booked session #{session_id}",
        )

        return JsonResponse({"message": "Session created and booked", "session_id": session_id}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def create_reservation(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        customer_id = data.get("customer_id")
        session_id = data.get("session_id")
        number_of_people = data.get("number_of_people")

        if not customer_id or not session_id or not number_of_people:
            return JsonResponse({"error": "customer_id, session_id, number_of_people are required"}, status=400)

        affected = ReservationRepository.create_reservation(customer_id, session_id, number_of_people)
        return JsonResponse({"message": "Reservation created", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_game_copies_by_branch(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    branch_id = request.GET.get("branch_id")
    only_available_raw = request.GET.get("only_available", "true")
    only_available = only_available_raw.lower() in ["1", "true", "yes"]

    if not branch_id:
        return JsonResponse({"error": "branch_id is required"}, status=400)

    try:
        rows = ReservationRepository.list_game_copies_by_branch(branch_id, only_available=only_available)
        return JsonResponse({"game_copies": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_available_games_for_session(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    session_id = request.GET.get("session_id")
    branch_id = request.GET.get("branch_id")
    if not session_id or not branch_id:
        return JsonResponse({"error": "session_id and branch_id are required"}, status=400)

    try:
        rows = ReservationRepository.list_available_games_for_session(
            session_id=session_id,
            branch_id=branch_id,
            search=request.GET.get("search"),
        )
        return JsonResponse({"games": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_all_game_copies(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        rows = ReservationRepository.list_all_game_copies(request.GET.get("branch_id"))
        return JsonResponse({"game_copies": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_session_game_copies(request, session_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        user_id = request.GET.get("user_id")
        if user_id:
            rows = ReservationRepository.list_session_game_copies_for_user(session_id, user_id)
        else:
            rows = ReservationRepository.list_session_game_copies(session_id)
        return JsonResponse({"game_copies": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def attach_game_copy_to_session(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        game_id = data.get("game_id")
        copy_id = data.get("copy_id")

        if None in [session_id, game_id, copy_id]:
            return JsonResponse({"error": "session_id, game_id, copy_id are required"}, status=400)

        affected = ReservationRepository.attach_game_copy_to_session(session_id, game_id, copy_id)
        return JsonResponse({"message": "Game copy attached to session", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def reserve_game_for_session(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        branch_id = data.get("branch_id")
        game_id = data.get("game_id")

        if None in [session_id, branch_id, game_id]:
            return JsonResponse({"error": "session_id, branch_id, and game_id are required"}, status=400)

        affected = ReservationRepository.attach_first_available_game_copy(session_id, branch_id, game_id)
        if affected == 0:
            from core.repositories.game_repo import GameRepository

            return JsonResponse(
                {
                    "error": "Selected game is not currently available",
                    "suggestions": GameRepository.suggest_similar_games(game_id, branch_id),
                },
                status=409,
            )

        return JsonResponse({"message": "Current game updated for session", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_game_copy_state(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        game_id = data.get("game_id")
        copy_id = data.get("copy_id")
        copy_condition = data.get("condition")
        is_available = data.get("is_available")

        if None in [game_id, copy_id]:
            return JsonResponse({"error": "game_id and copy_id are required"}, status=400)

        affected = ReservationRepository.update_game_copy_state(
            game_id,
            copy_id,
            copy_condition=copy_condition,
            is_available=is_available,
        )
        return JsonResponse({"message": "Game copy state updated", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_session_status(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        status = data.get("status")

        if not session_id or not status:
            return JsonResponse({"error": "session_id and status are required"}, status=400)

        affected = ReservationRepository.update_session_status(session_id, status)
        return JsonResponse({"message": "Session status updated", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_customer_reservations(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    customer_id = request.GET.get("customer_id")
    if not customer_id:
        return JsonResponse({"error": "customer_id is required"}, status=400)

    try:
        rows = ReservationRepository.list_customer_reservations(customer_id)
        return JsonResponse({"reservations": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_admin_reservations(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        rows = ReservationRepository.list_admin_reservations(
            branch_id=request.GET.get("branch_id"),
            slot_date=request.GET.get("date"),
            start_hour=request.GET.get("start_hour"),
            end_hour=request.GET.get("end_hour"),
            search_query=request.GET.get("search"),
        )
        return JsonResponse({"reservations": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def delete_reservation(request):
    if request.method != "DELETE":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        customer_id = data.get("customer_id")
        session_id = data.get("session_id")

        if not customer_id or not session_id:
            return JsonResponse({"error": "customer_id and session_id are required"}, status=400)

        affected = ReservationRepository.delete_reservation(customer_id, session_id)
        return JsonResponse({"message": "Reservation deleted", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
