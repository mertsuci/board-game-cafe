import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.tournament_repo import TournamentRepository
from core.repositories.user_repo import UserRepository


def _require_admin(user_id):
    if not user_id:
        raise ValueError("admin_user_id is required")
    role = UserRepository.get_user_role(user_id)
    if role != "admin":
        raise PermissionError("Only admins can perform this tournament action")


@csrf_exempt
def list_tournaments(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        user_id = request.GET.get("user_id")
        filters = {
            "game_id": request.GET.get("game_id"),
            "format": request.GET.get("format"),
            "branch_id": request.GET.get("branch_id"),
            "date_from": request.GET.get("date_from"),
            "date_to": request.GET.get("date_to"),
            "entry_fee_min": request.GET.get("entry_fee_min"),
            "entry_fee_max": request.GET.get("entry_fee_max"),
            "only_open_slots": request.GET.get("open_slots") in ["1", "true", "yes"],
            "search": request.GET.get("search"),
        }
        tournaments = TournamentRepository.list_tournaments(user_id=user_id, filters=filters, admin=False)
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
        payment_recorded = bool(data.get("payment_recorded"))
        if not user_id or not tournament_id:
            return JsonResponse({"error": "user_id and tournament_id are required"}, status=400)
        registration_id = TournamentRepository.register_customer(user_id, tournament_id, payment_recorded=payment_recorded)
        return JsonResponse({"message": "Tournament joined", "registration_id": registration_id}, status=201)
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
        affected = TournamentRepository.leave_tournament(user_id, tournament_id)
        return JsonResponse({"message": "Tournament registration cancelled", "affected_rows": affected}, status=200)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=404)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def admin_list_tournaments(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        admin_user_id = request.GET.get("admin_user_id")
        _require_admin(admin_user_id)
        tournaments = TournamentRepository.list_tournaments(
            user_id=None,
            filters={
                "format": request.GET.get("format"),
                "branch_id": request.GET.get("branch_id"),
                "search": request.GET.get("search"),
            },
            admin=True,
        )
        return JsonResponse({"tournaments": tournaments}, status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def create_tournament(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        admin_user_id = data.get("admin_user_id")
        _require_admin(admin_user_id)
        tournament_id = TournamentRepository.create_tournament(admin_user_id, data)
        return JsonResponse({"message": "Tournament created", "tournament_id": tournament_id}, status=201)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=400)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def close_registration(request, tournament_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or b"{}")
        _require_admin(data.get("admin_user_id"))
        TournamentRepository.close_registration_and_generate(
            tournament_id,
            seeding_mode=data.get("seeding_mode", "random"),
        )
        return JsonResponse({"message": "Registration closed and tournament structure generated"}, status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=409)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_tournament_matches(request, tournament_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        standings = TournamentRepository.list_tournament_standings(tournament_id)
        matches = TournamentRepository.list_tournament_matches(tournament_id)
        return JsonResponse({"matches": matches, "standings": standings}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def record_match_result(request, tournament_id, match_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        _require_admin(data.get("admin_user_id"))
        TournamentRepository.record_match_result(
            tournament_id=tournament_id,
            match_id=match_id,
            winner_user_id=data.get("winner_user_id"),
            score=data.get("score"),
            status=data.get("status", "completed"),
        )
        return JsonResponse({"message": "Match result saved"}, status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=400)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def complete_tournament(request, tournament_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or b"{}")
        _require_admin(data.get("admin_user_id"))
        TournamentRepository.complete_tournament(tournament_id)
        return JsonResponse({"message": "Tournament completed and rewards granted"}, status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except ValueError as error:
        return JsonResponse({"error": str(error)}, status=409)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def archive_tournament(request, tournament_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or b"{}")
        _require_admin(data.get("admin_user_id"))
        TournamentRepository.archive_tournament(tournament_id)
        return JsonResponse({"message": "Tournament archived"}, status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def tournament_reports(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        _require_admin(request.GET.get("admin_user_id"))
        return JsonResponse(TournamentRepository.get_reports(), status=200)
    except PermissionError as error:
        return JsonResponse({"error": str(error)}, status=403)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
