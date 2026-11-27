from typing import Annotated

from fastapi import APIRouter, Depends

from fraudlens_api.container import Services
from fraudlens_api.dependencies import get_services
from fraudlens_api.schemas import Health, ModelCard

router = APIRouter(tags=["system"])

ServicesDep = Annotated[Services, Depends(get_services)]


@router.get("/health")
def get_health(services: ServicesDep) -> Health:
    return Health(model_version=services.model_version, model_is_stub=services.model_is_stub)


@router.get("/model")
def get_model_card(services: ServicesDep) -> ModelCard:
    return services.model_card
