from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.customer_repo import CustomerRepository
from core.repositories.game_repo import GameRepository


@csrf_exempt
def list_games(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        games = GameRepository.list_games(
            search=request.GET.get("search"),
            genre=request.GET.get("genre"),
            player_count_range=request.GET.get("player_count_range"),
            difficulty_min=request.GET.get("difficulty_min"),
            difficulty_max=request.GET.get("difficulty_max"),
            play_time_min=request.GET.get("play_time_min"),
            play_time_max=request.GET.get("play_time_max"),
            availability=request.GET.get("availability"),
            branch_id=request.GET.get("branch_id"),
        )
        return JsonResponse({"games": games}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def suggest_similar_games(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    game_id = request.GET.get("game_id")
    branch_id = request.GET.get("branch_id")
    if not game_id or not branch_id:
        return JsonResponse({"error": "game_id and branch_id are required"}, status=400)

    try:
        games = GameRepository.suggest_similar_games(game_id, branch_id)
        return JsonResponse({"suggestions": games}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def rate_game(request):
    if request.method not in ["POST", "PATCH"]:
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        import json
        from core.database.db_manager import execute_read

        data = json.loads(request.body)
        game_id = data.get("game_id")
        user_id = data.get("user_id")
        rating = data.get("rating")
        comment = data.get("comment")

        if None in [game_id, user_id, rating]:
            return JsonResponse({"error": "game_id, user_id, and rating are required"}, status=400)

        prior_rating = execute_read(
            "SELECT rating FROM GAME_RATING WHERE game_id = %s AND user_id = %s",
            [game_id, user_id],
        )
        affected = GameRepository.upsert_rating(game_id, user_id, rating, comment)
        if not prior_rating:
            CustomerRepository.add_loyalty_points(
                user_id,
                CustomerRepository.RATING_POINTS,
                "Game Rating",
                f"Rated game #{game_id}",
            )
        return JsonResponse({"message": "Rating saved", "affected_rows": affected}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)


@csrf_exempt
def list_game_ratings(request, game_id):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        ratings = GameRepository.list_game_ratings(game_id)
        return JsonResponse({"ratings": ratings}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
