import json
import os
from django.core.mail import EmailMessage
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from datetime import datetime
from django.contrib.auth.hashers import check_password, make_password
from core.repositories.user_repo import UserRepository


def _send_invitation_email(recipient_email, role, invitation_link):
    email_user = os.getenv("EMAIL_USER")
    email_password = os.getenv("EMAIL_PASSWORD")
    if not email_user or not email_password:
        return False, "Email is not configured; invitation link was generated for manual sharing."

    message = EmailMessage(
        subject="Board Game Cafe Staff Invitation",
        body=(
            f"You were invited to join the Board Game Cafe system as a {role}.\n\n"
            f"Open this link to create your account or accept the invitation:\n{invitation_link}\n\n"
            "This invitation expires in 7 days."
        ),
        to=[recipient_email],
    )

    try:
        message.send(fail_silently=False)
        return True, "Invitation email sent successfully."
    except Exception as error:
        return False, f"Invitation email could not be sent automatically: {error}"

@csrf_exempt # Temporary for development; prevents 403 errors from React
def register_user(request):
    """Register a new user and automatically create customer role"""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            username = data.get('username')
            full_name = data.get('full_name')
            email = data.get('email')
            password = data.get('password')

            # 1. Basic Validation
            if not (username or full_name) or not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            # 2. Check if user exists (SELECT)
            if UserRepository.get_user_by_email(email):
                return JsonResponse({"error": "Email already registered"}, status=400)

            # 3. Hash password before persistence
            hashed_pw = make_password(password)

            # 4. Save to DB (INSERT) - creates user and automatically creates customer record
            display_name = full_name or username
            user_id = UserRepository.create_user(display_name, email, hashed_pw)

            if user_id:
                return JsonResponse({
                    "message": "Registration successful!",
                    "user_id": user_id,
                    "role": "customer"
                }, status=201)
            else:
                return JsonResponse({"error": "Failed to create user"}, status=500)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
    
    return JsonResponse({"error": "Method not allowed"}, status=405)

@csrf_exempt
def login_user(request):
    """Login user and determine their role based on subtype table"""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            email = data.get('email')
            password = data.get('password')

            # 1. Validation
            if not email or not password:
                return JsonResponse({"error": "All fields are required"}, status=400)

            # 2. Check user (SELECT by email)
            user = UserRepository.get_user_by_email(email)

            if not user:
                return JsonResponse({"error": "Invalid email or password"}, status=401)

            # 3. Check hashed password; if legacy plain text is found, upgrade it in-place
            stored_password = user['password_hash']
            password_matches = check_password(password, stored_password)
            if not password_matches and stored_password == password:
                UserRepository.update_password(user['user_id'], password)
                password_matches = True

            if not password_matches:
                return JsonResponse({"error": "Invalid email or password"}, status=401)

            # 4. Determine user role
            role = UserRepository.get_user_role(user['user_id'])

            # 5. Return success with role
            return JsonResponse({
                "message": "Login successful",
                "user": {
                    "id": user['user_id'],
                    "username": user['full_name'],
                    "email": user['email'],
                    "role": role
                }
            }, status=200)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)

@csrf_exempt
def accept_staff_invitation(request):
    """Accept a staff invitation via token and assign role"""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            token = data.get('token')
            email = data.get('email')
            password = data.get('password')  # Only if registering new user
            username = data.get('username')  # Only if registering new user

            # 1. Validate token
            if not token:
                return JsonResponse({"error": "Token is required"}, status=400)

            invitation = UserRepository.get_staff_invitation(token)

            # 2. Check if invitation exists
            if not invitation:
                return JsonResponse({"error": "Invalid token"}, status=400)

            # 3. Check if invitation is expired
            expires_at = invitation['expires_at']
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at < datetime.now():
                return JsonResponse({"error": "Invitation has expired"}, status=400)

            # 4. Check if invitation already accepted
            if invitation['accepted']:
                return JsonResponse({"error": "Invitation already accepted"}, status=400)

            # 5. Check if user exists
            user = UserRepository.get_user_by_email(invitation['email'])

            if not user:
                # User doesn't exist - create new user
                if not password or not username:
                    return JsonResponse({"error": "Username and password required for new user registration"}, status=400)

                # Create user with hashed password (this also creates customer record)
                hashed_pw = make_password(password)
                user_id = UserRepository.create_user(username, invitation['email'], hashed_pw)
                if not user_id:
                    return JsonResponse({"error": "Failed to create user"}, status=500)
            else:
                user_id = user['user_id']

            # 6. Assign staff role (admin or employee)
            if not UserRepository.assign_staff_role(user_id, invitation['role']):
                return JsonResponse({"error": "Failed to assign role"}, status=500)

            # 7. Mark invitation as accepted
            if not UserRepository.mark_invitation_accepted(token):
                return JsonResponse({"error": "Failed to mark invitation as accepted"}, status=500)

            # 8. Return success with role
            return JsonResponse({
                "message": "Invitation accepted successfully",
                "user": {
                    "id": user_id,
                    "email": invitation['email'],
                    "role": invitation['role']
                }
            }, status=200)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)

@csrf_exempt
def create_staff_invitation(request):
    """Admin endpoint to create a staff invitation"""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            email = data.get('email')
            role = data.get('role')

            # 1. Validation
            if not email or not role:
                return JsonResponse({"error": "Email and role are required"}, status=400)

            if role not in ['admin', 'employee']:
                return JsonResponse({"error": "Role must be 'admin' or 'employee'"}, status=400)

            # 2. Check if invitation already exists for this email
            existing_invitation = UserRepository.get_invitation_by_email(email)
            if existing_invitation and not existing_invitation['accepted']:
                return JsonResponse({"error": "An invitation already exists for this email"}, status=400)

            # 3. Create invitation
            token = UserRepository.create_staff_invitation(email, role)

            if token:
                invitation_link = f"http://localhost:5173/accept-invitation?token={token}"
                email_sent, email_message = _send_invitation_email(email, role, invitation_link)
                return JsonResponse({
                    "message": "Invitation created successfully",
                    "token": token,
                    "email": email,
                    "role": role,
                    "invitation_link": invitation_link,
                    "email_sent": email_sent,
                    "email_message": email_message,
                }, status=201)
            else:
                return JsonResponse({"error": "Failed to create invitation"}, status=500)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)

@csrf_exempt
def make_user_staff(request):
    """Make an existing user a staff member (admin or employee)"""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            user_id = data.get('user_id')
            role = data.get('role')

            # 1. Validation
            if not user_id or not role:
                return JsonResponse({"error": "User ID and role are required"}, status=400)

            if role not in ['admin', 'employee']:
                return JsonResponse({"error": "Role must be 'admin' or 'employee'"}, status=400)

            # 2. Check if user exists
            user = UserRepository.get_user_by_id(user_id)
            if not user:
                return JsonResponse({"error": "User not found"}, status=404)

            # 3. Check if user already has this role
            current_role = UserRepository.get_user_role(user_id)
            if current_role in ['admin', 'employee', 'staff']:
                return JsonResponse({
                    "error": f"User already has staff role: {current_role}"
                }, status=400)

            # 4. Assign staff role
            if UserRepository.assign_staff_role(user_id, role):
                return JsonResponse({
                    "message": f"User successfully assigned {role} role",
                    "user": {
                        "id": user['user_id'],
                        "username": user['full_name'],
                        "email": user['email'],
                        "role": role
                    }
                }, status=200)
            else:
                return JsonResponse({"error": "Failed to assign role"}, status=500)

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)
