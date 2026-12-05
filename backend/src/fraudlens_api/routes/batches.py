from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, UploadFile

from fraudlens_api.container import Services
from fraudlens_api.dependencies import get_services
from fraudlens_api.schemas import (
    DEFAULT_REVIEW_COST,
    REVIEW_COST_MAX,
    REVIEW_COST_MIN,
    BatchCreated,
    BatchSummary,
    QueuePage,
)
from fraudlens_api.services.review_queue import SortBy, SortOrder

router = APIRouter(tags=["batches"])

ServicesDep = Annotated[Services, Depends(get_services)]
ReviewCostQuery = Annotated[float, Query(ge=REVIEW_COST_MIN, le=REVIEW_COST_MAX)]
CSV_MEDIA_TYPE = "text/csv"


@router.post("/batches", status_code=201)
def create_batch(file: UploadFile, services: ServicesDep) -> BatchCreated:
    limit = services.batches.max_upload_bytes + 1
    return services.batches.create_from_csv(file.filename or "upload.csv", file.file.read(limit))


@router.post("/batches/demo", status_code=201, tags=["demo"])
def create_demo_batch(services: ServicesDep) -> BatchCreated:
    return services.batches.create_demo()


@router.get("/batches/{batch_id}/summary")
def get_batch_summary(
    batch_id: str, services: ServicesDep, review_cost: ReviewCostQuery = DEFAULT_REVIEW_COST
) -> BatchSummary:
    return services.batches.summary(batch_id, review_cost)


@router.get("/batches/{batch_id}/queue")
def get_batch_queue(
    batch_id: str,
    services: ServicesDep,
    review_cost: ReviewCostQuery = DEFAULT_REVIEW_COST,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
    sort_by: SortBy = "expected_loss",
    order: SortOrder = "desc",
) -> QueuePage:
    return services.batches.queue(batch_id, review_cost, page, page_size, sort_by, order)


@router.get(
    "/batches/{batch_id}/export",
    response_class=Response,
    responses={200: {"content": {"text/csv": {"schema": {"type": "string"}}}}},
)
def export_batch_queue(
    batch_id: str, services: ServicesDep, review_cost: ReviewCostQuery = DEFAULT_REVIEW_COST
) -> Response:
    content = services.batches.export(batch_id, review_cost)
    return Response(
        content,
        media_type=CSV_MEDIA_TYPE,
        headers={"Content-Disposition": 'attachment; filename="flagged_transactions.csv"'},
    )


@router.get(
    "/demo/sample.csv",
    tags=["demo"],
    response_class=Response,
    responses={200: {"content": {"text/csv": {"schema": {"type": "string"}}}}},
)
def get_demo_sample_csv(services: ServicesDep) -> Response:
    return Response(
        services.demo_csv,
        media_type=CSV_MEDIA_TYPE,
        headers={"Content-Disposition": 'attachment; filename="demo_batch.csv"'},
    )
