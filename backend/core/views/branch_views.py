from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.repositories.branch_repo import BranchRepository


@csrf_exempt
def list_branches(request):
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        branches = BranchRepository.list_branches()
        return JsonResponse({"branches": branches}, status=200)
    except Exception as error:
        return JsonResponse({"error": str(error)}, status=500)
