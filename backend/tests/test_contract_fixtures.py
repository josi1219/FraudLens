import json
from pathlib import Path

import pytest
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
