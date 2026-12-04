import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from fraudlens_api.schemas import (
    BatchCreated,
    BatchSummary,
    ErrorResponse,
    Health,
    ModelCard,
    QueuePage,
    ScoreRequest,
    ScoreResponse,
)
from tests.conftest import FIXTURES_DIR

FIXTURE_MODELS: dict[str, type[BaseModel]] = {
    "health.json": Health,
    "model-card.json": ModelCard,
    "batch-created.json": BatchCreated,
    "batch-summary.json": BatchSummary,
    "queue-page.json": QueuePage,
    "score-request.json": ScoreRequest,
    "score-response.json": ScoreResponse,
    "error-missing-columns.json": ErrorResponse,
    "error-invalid-values.json": ErrorResponse,
}


@pytest.mark.parametrize("name", sorted(FIXTURE_MODELS))
def test_contract_fixture_round_trips_through_the_response_model(name: str) -> None:
    payload = json.loads(Path(FIXTURES_DIR / name).read_text())

    model = FIXTURE_MODELS[name].model_validate(payload)

    assert model.model_dump(exclude_none=True) == payload


def test_every_fixture_is_covered() -> None:
    assert {path.name for path in FIXTURES_DIR.glob("*.json")} == set(FIXTURE_MODELS)


def test_generated_openapi_declares_core_api_responses(client: TestClient) -> None:
    response = client.get("/api/openapi.json")

    assert response.status_code == 200
    document = response.json()
    assert document["openapi"].startswith("3.1.")

    expected_responses = {
        ("/api/v1/health", "get", "200"): "Health",
        ("/api/v1/model", "get", "200"): "ModelCard",
        ("/api/v1/batches", "post", "201"): "BatchCreated",
        ("/api/v1/batches/demo", "post", "201"): "BatchCreated",
        ("/api/v1/batches/{batch_id}/summary", "get", "200"): "BatchSummary",
        ("/api/v1/batches/{batch_id}/queue", "get", "200"): "QueuePage",
        ("/api/v1/score", "post", "200"): "ScoreResponse",
    }
    for (path, method, status), schema_name in expected_responses.items():
        operation = document["paths"][path][method]
        schema = operation["responses"][status]["content"]["application/json"]["schema"]
        assert schema["$ref"] == f"#/components/schemas/{schema_name}"

    score_request = document["paths"]["/api/v1/score"]["post"]["requestBody"]
    request_schema = score_request["content"]["application/json"]["schema"]
    assert request_schema["$ref"] == "#/components/schemas/ScoreRequest"
    assert (
        "text/csv"
        in document["paths"]["/api/v1/batches/{batch_id}/export"]["get"]["responses"]["200"][
            "content"
        ]
    )
