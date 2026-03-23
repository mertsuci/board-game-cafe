import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
# from django.contrib.auth.hashers import make_password
from core.repositories.user_repo import UserRepository

@csrf_exempt # Temporary for development; prevents 403 errors from React
def register_user(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            username = data.get('username')
            email = data.get('email')
            password = data.get('password')

            # 1. Basic Validation
            if not username or not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            # 2. Check if user exists (SELECT)
            if UserRepository.get_user_by_email(email):
                return JsonResponse({"error": "Email already registered"}, status=400)

            # 3. Hash the password (remove for now to simplify testing)
            # hashed_pw = make_password(password)

            # 4. Save to DB (INSERT)
            UserRepository.create_user(username, email, password)

            return JsonResponse({"message": "Registration successful!"}, status=201)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
    
    return JsonResponse({"error": "Method not allowed"}, status=405)

@csrf_exempt
def login_user(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            email = data.get('email')
            password = data.get('password')
            print(f"DEBUG: Searching for user with email: '{email}'")

            # 1. Validation
            if not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            # 2. Check user (SELECT by email)
            user = UserRepository.get_user_by_email(email)
            print(f"DEBUG: Result found: {user}")

            # 3. Check password (plain for now)
            # assuming user = (id, username, email, password, created_at)

            if user['password'] != password:
                return JsonResponse({"error": "Invalid password"}, status=401)

            return JsonResponse({
                "message": "Login successful",
                "user": {
                    "username": user['username'],
                    "email": user['email']
                }
            }, status=200)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)