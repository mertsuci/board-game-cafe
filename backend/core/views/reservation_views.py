import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.reservation_repo import ReservationRepository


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
