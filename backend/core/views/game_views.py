from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.game_repo import GameRepository


@csrf_exempt
def list_games(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        games = GameRepository.list_games()
        return JsonResponse({"games": games}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
