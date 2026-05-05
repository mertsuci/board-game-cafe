import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.customer_repo import CustomerRepository


@csrf_exempt
def list_customers(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        customers = CustomerRepository.list_customers()
        return JsonResponse(
            {
                "customers": customers,
                "tier_distribution": CustomerRepository.get_customer_tier_distribution(),
                "top_customers": CustomerRepository.get_top_customers(),
            },
            status=200,
        )
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def clear_customer_balance(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")
        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)
        CustomerRepository.clear_customer_balance(user_id)
        return JsonResponse({"message": "Customer balance cleared"}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def get_loyalty_profile(request, user_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        profile = CustomerRepository.get_loyalty_profile(user_id)
        if not profile:
            return JsonResponse({"error": "Customer not found"}, status=404)
        return JsonResponse(
            {
                "profile": profile,
                "transactions": CustomerRepository.list_loyalty_transactions(user_id),
            },
            status=200,
        )
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_tournaments(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        tournaments = CustomerRepository.list_tournaments(request.GET.get("user_id"))
        return JsonResponse({"tournaments": tournaments}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def join_tournament(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")
        tournament_id = data.get("tournament_id")

        if not user_id or not tournament_id:
            return JsonResponse({"error": "user_id and tournament_id are required"}, status=400)

        affected = CustomerRepository.join_tournament(user_id, tournament_id)
        return JsonResponse({"message": "Tournament joined", "affected_rows": affected}, status=200)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=409)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def leave_tournament(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")
        tournament_id = data.get("tournament_id")

        if not user_id or not tournament_id:
            return JsonResponse({"error": "user_id and tournament_id are required"}, status=400)

        affected = CustomerRepository.leave_tournament(user_id, tournament_id)
        if affected == 0:
            return JsonResponse({"error": "Tournament registration not found"}, status=404)
        return JsonResponse({"message": "Tournament left", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
