from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient
from fraudlens_ml.artifacts import DEMO_BATCH_FILE, load_model_card
from fraudlens_ml.inference import FraudModel
from fraudlens_ml.rounding import round_probability

from fraudlens_api.app import create_app
from fraudlens_api.settings import Settings

ARTIFACT_DIR = Path(__file__).resolve().parents[2] / "ml" / "artifacts" / "current"


def test_committed_demo_matches_direct_model_predictions() -> None:
    model = FraudModel.load(ARTIFACT_DIR)
    demo = pd.read_csv(ARTIFACT_DIR / DEMO_BATCH_FILE)

    with TestClient(create_app(Settings(artifact_dir=ARTIFACT_DIR))) as client:
        card = client.get("/api/v1/model")
        assert card.status_code == 200
        assert card.json() == load_model_card(ARTIFACT_DIR)

        created = client.post("/api/v1/batches/demo")
        assert created.status_code == 201
        response = client.get(
            f"/api/v1/batches/{created.json()['batch_id']}/queue",
            params={"review_cost": 0.5, "page_size": 5},
        )
        assert response.status_code == 200
        items = response.json()["items"]

    assert items
    inputs = demo.iloc[[item["row_id"] - 1 for item in items]]
    predictions = model.predict(inputs)
    for index, item in enumerate(items):
        assert item["fraud_probability"] == round_probability(predictions.probabilities[index])
        assert item["top_reasons"] == [
            {
                "feature": reason.feature,
                "value": round(reason.value, 6),
                "contribution": round(reason.contribution, 6),
            }
            for reason in predictions.reasons[index]
        ]
