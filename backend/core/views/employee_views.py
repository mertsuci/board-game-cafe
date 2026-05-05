import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.employee_repo import EmployeeRepository


@csrf_exempt
def list_employees(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        employees = EmployeeRepository.list_employees()
        for employee in employees:
            employee_id = employee["user_id"]
            employee["shifts"] = EmployeeRepository.list_employee_shifts(employee_id)
        return JsonResponse({"employees": employees}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_employee_candidates(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        candidates = EmployeeRepository.list_employee_candidates()
        return JsonResponse({"candidates": candidates}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def get_employee_profile(request, user_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        profile = EmployeeRepository.get_employee_profile(user_id)
        if not profile:
            return JsonResponse({"error": "Employee not found"}, status=404)
        profile["shifts"] = EmployeeRepository.list_employee_shifts(user_id)
        return JsonResponse({"profile": profile}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_employee_profile(request, user_id):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        branch_id = data.get("branch_id")
        phone = data.get("phone")
        affected = EmployeeRepository.update_employee_profile(user_id, branch_id=branch_id, phone=phone)
        profile = EmployeeRepository.get_employee_profile(user_id)
        if profile:
            profile["shifts"] = EmployeeRepository.list_employee_shifts(user_id)
        return JsonResponse({"message": "Employee profile updated", "affected_rows": affected, "profile": profile}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def add_employee_shift(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")
        day_of_week = data.get("day_of_week")
        start_time = data.get("start_time")
        end_time = data.get("end_time")

        if None in [user_id, day_of_week, start_time, end_time]:
            return JsonResponse({"error": "user_id, day_of_week, start_time, end_time are required"}, status=400)

        affected = EmployeeRepository.add_employee_shift(user_id, day_of_week, start_time, end_time)
        shifts = EmployeeRepository.list_employee_shifts(user_id)
        return JsonResponse({"message": "Shift added", "affected_rows": affected, "shifts": shifts}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def update_employee_shift(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        shift_id = data.get("shift_id")
        day_of_week = data.get("day_of_week")
        start_time = data.get("start_time")
        end_time = data.get("end_time")

        if None in [shift_id, day_of_week, start_time, end_time]:
            return JsonResponse({"error": "shift_id, day_of_week, start_time, end_time are required"}, status=400)

        affected = EmployeeRepository.update_employee_shift(shift_id, day_of_week, start_time, end_time)
        return JsonResponse({"message": "Shift updated", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def delete_employee_shift(request):
    if request.method != "DELETE":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        shift_id = data.get("shift_id")

        if shift_id is None:
            return JsonResponse({"error": "shift_id is required"}, status=400)

        affected = EmployeeRepository.delete_employee_shift(shift_id)
        return JsonResponse({"message": "Shift deleted", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def remove_employee(request):
    if request.method != "DELETE":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")

        if user_id is None:
            return JsonResponse({"error": "user_id is required"}, status=400)

        affected = EmployeeRepository.remove_employee(user_id)
        return JsonResponse({"message": "Employee removed", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_notifications(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user_id = request.GET.get("user_id")
    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    try:
        notifications = EmployeeRepository.list_notifications(user_id)
        return JsonResponse({"notifications": notifications}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def create_notification(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        user_id = data.get("user_id")
        notification_type = data.get("notification_type")
        title = data.get("title")
        message = data.get("message")
        priority = data.get("priority")

        if None in [user_id, notification_type, title, message, priority]:
            return JsonResponse({"error": "user_id, notification_type, title, message, priority are required"}, status=400)

        affected = EmployeeRepository.create_notification(user_id, notification_type, title, message, priority)
        return JsonResponse({"message": "Notification created", "affected_rows": affected}, status=201)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def mark_notification_read(request):
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        notification_id = data.get("notification_id")

        if notification_id is None:
            return JsonResponse({"error": "notification_id is required"}, status=400)

        affected = EmployeeRepository.mark_notification_read(notification_id)
        return JsonResponse({"message": "Notification updated", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def delete_notification(request):
    if request.method != "DELETE":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        notification_id = data.get("notification_id")
        user_id = data.get("user_id")

        if notification_id is None and user_id is None:
            return JsonResponse({"error": "notification_id or user_id is required"}, status=400)

        if notification_id is not None:
            affected = EmployeeRepository.delete_notification(notification_id)
        else:
            affected = EmployeeRepository.clear_notifications(user_id)

        return JsonResponse({"message": "Notification(s) deleted", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
