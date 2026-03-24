import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.user_repo import UserRepository


@csrf_exempt
def register_user(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            username = data.get("username")
            email = data.get("email")
            password = data.get("password")

            if not username or not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            if UserRepository.is_email_registered(email):
                return JsonResponse({"error": "Email already registered"}, status=400)

            user_id = UserRepository.create_user(username, email, password)
            profile = UserRepository.get_user_role_profile(user_id) if user_id else None

            return JsonResponse({
                "message": "Registration successful!",
                "user": {
                    "id": user_id,
                    "username": username,
                    "email": email,
                    "role": profile["role"] if profile else "CUSTOMER",
                },
            }, status=201)

        except Exception as error:
            return JsonResponse({"error": str(error)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)


@csrf_exempt
def login_user(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            email = data.get("email")
            password = data.get("password")

            if not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            user = UserRepository.get_user_by_email(email)
            if not user:
                return JsonResponse({"error": "User not found"}, status=404)

            if user["password"] != password:
                return JsonResponse({"error": "Invalid password"}, status=401)

            profile = UserRepository.get_user_role_profile(user["id"])

            return JsonResponse({
                "message": "Login successful",
                "user": {
                    "id": user["id"],
                    "username": user["username"],
                    "email": user["email"],
                    "role": user.get("role") or (profile["role"] if profile else "USER"),
                    "profile": profile,
                },
            }, status=200)

        except Exception as error:
            return JsonResponse({"error": str(error)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)