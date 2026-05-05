import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.nutrition_repo import NutritionRepository


@csrf_exempt
def list_nutrition_items(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        items = NutritionRepository.list_available_items()
        return JsonResponse({"items": items}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def filter_food_items(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    category = request.GET.get("category")
    is_vegan_raw = request.GET.get("is_vegan")
    is_vegan = None
    if is_vegan_raw is not None:
        is_vegan = is_vegan_raw.lower() in ["1", "true", "yes"]

    try:
        rows = NutritionRepository.filter_food(category=category, is_vegan=is_vegan)
        return JsonResponse({"items": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def filter_beverage_items(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    temperature = request.GET.get("temperature")
    size = request.GET.get("size")

    try:
        rows = NutritionRepository.filter_beverage(temperature=temperature, size=size)
        return JsonResponse({"items": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def create_order(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        order_id = data.get("order_id")
        order_status = data.get("order_status")
        total_price = data.get("total_price", 0)
        timestamp_value = data.get("timestamp")
        customer_id = data.get("user_id", data.get("customer_id"))

        if None in [order_status, timestamp_value, customer_id]:
            return JsonResponse({"error": "order_status, timestamp, user_id are required"}, status=400)

        result = NutritionRepository.create_order(
            order_id=order_id,
            order_status=order_status,
            total_price=total_price,
            timestamp_value=timestamp_value,
            customer_id=customer_id,
        )
        return JsonResponse(
            {
                "message": "Order created",
                "affected_rows": result["affected_rows"],
                "order_id": result["order_id"],
            },
            status=201,
        )
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def add_order_item(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        order_id = data.get("order_id")
        item_id = data.get("item_id")
        quantity = data.get("quantity")

        if None in [order_id, item_id, quantity]:
            return JsonResponse({"error": "order_id, item_id, quantity are required"}, status=400)

        affected = NutritionRepository.add_order_item(order_id, item_id, quantity)
        return JsonResponse({"message": "Order item added", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_nutrition_availability(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        item_id = data.get("item_id")
        is_available = data.get("is_available")

        if item_id is None or is_available is None:
            return JsonResponse({"error": "item_id and is_available are required"}, status=400)

        affected = NutritionRepository.update_item_availability(item_id, is_available)
        return JsonResponse({"message": "Availability updated", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def get_order_details(request, order_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        rows = NutritionRepository.get_order_details(order_id)
        if not rows:
            return JsonResponse({"error": "Order not found"}, status=404)
        return JsonResponse({"order_details": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_user_orders(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user_id = request.GET.get("user_id")
    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    try:
        rows = NutritionRepository.list_orders_by_user(user_id)
        return JsonResponse({"orders": rows}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def calculate_order_total(request, order_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        calculation = NutritionRepository.calculate_order_total(order_id)
        return JsonResponse({"calculation": calculation}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_order_total(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        order_id = data.get("order_id")
        if order_id is None:
            return JsonResponse({"error": "order_id is required"}, status=400)

        affected = NutritionRepository.update_order_total_price(order_id)
        details = NutritionRepository.get_order_details(order_id)
        return JsonResponse({"message": "Order total updated", "affected_rows": affected, "order_details": details}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
