import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.checkout_repo import CheckoutRepository


@csrf_exempt
def list_session_bills(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        bills = CheckoutRepository.list_session_bills()
        return JsonResponse({"bills": bills}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_incidents(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        incidents = CheckoutRepository.list_incidents(request.GET.get("session_id"))
        return JsonResponse({"incidents": incidents}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def get_session_bill(request, session_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        bill_row = CheckoutRepository.get_session_bill(session_id)
        if not bill_row:
            return JsonResponse({"error": "Session not found"}, status=404)
        return JsonResponse({"bill": bill_row}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def add_incident(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        game_id = data.get("game_id")
        copy_id = data.get("copy_id")
        description = data.get("description")
        fee = data.get("fee")
        condition = data.get("condition")

        if not all([session_id, game_id, copy_id, description]) or fee is None:
            return JsonResponse({"error": "session_id, game_id, copy_id, description, fee are required"}, status=400)

        affected = CheckoutRepository.add_incident(session_id, game_id, copy_id, description, fee)
        if condition is not None:
            from core.repositories.reservation_repo import ReservationRepository

            ReservationRepository.update_game_copy_state(game_id, copy_id, copy_condition=condition)
        return JsonResponse({"message": "Incident added", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def delete_incident(request):
    if request.method != "DELETE":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        game_id = data.get("game_id")
        copy_id = data.get("copy_id")

        if None in [session_id, game_id, copy_id]:
            return JsonResponse({"error": "session_id, game_id, and copy_id are required"}, status=400)

        affected = CheckoutRepository.delete_incident(session_id, game_id, copy_id)
        return JsonResponse({"message": "Incident deleted", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_session_fees(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        food_beverage_fee = data.get("food_beverage_fee")
        damage_fee = data.get("damage_fee")
        table_fee = data.get("table_fee")

        if not session_id:
            return JsonResponse({"error": "session_id is required"}, status=400)

        changed = 0
        if food_beverage_fee is not None:
            changed += CheckoutRepository.update_food_beverage_fee(session_id, food_beverage_fee)
        if damage_fee is not None:
            changed += CheckoutRepository.update_damage_fee(session_id, damage_fee)
        if table_fee is not None:
            changed += CheckoutRepository.update_table_fee(session_id, table_fee)

        return JsonResponse({"message": "Session fees updated", "affected_rows": changed}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def calculate_session_bill(request, session_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        calculated = CheckoutRepository.calculate_total_bill(session_id)
        if not calculated:
            return JsonResponse({"error": "Session not found"}, status=404)
        return JsonResponse({"calculation": calculated}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def apply_calculated_session_bill(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        session_id = data.get("session_id")
        if not session_id:
            return JsonResponse({"error": "session_id is required"}, status=400)

        affected = CheckoutRepository.apply_calculated_total_bill(session_id)
        latest = CheckoutRepository.get_session_bill(session_id)
        return JsonResponse({"message": "Calculated bill applied", "affected_rows": affected, "bill": latest}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
