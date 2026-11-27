from typing import Annotated

from fastapi import APIRouter, Depends

from fraudlens_api.container import Services
from fraudlens_api.dependencies import get_services
from fraudlens_api.schemas import ScoreRequest, ScoreResponse

router = APIRouter(tags=["scoring"])


@router.post("/score")
def score_transactions(
    request: ScoreRequest, services: Annotated[Services, Depends(get_services)]
) -> ScoreResponse:
    return services.scoring.score(request)
