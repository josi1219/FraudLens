from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient
from fraudlens_ml.artifacts import DEMO_BATCH_FILE, MODEL_FILE, load_model_card
from fraudlens_ml.inference import FraudModel
from fraudlens_ml.rounding import round_probability

from fraudlens_api.app import create_app
from fraudlens_api.settings import Settings

ARTIFACT_DIR = Path(__file__).resolve().parents[2] / "ml" / "artifacts" / "current"
MAX_MODEL_BYTES = 25 * 1024 * 1024
MAX_DEMO_BYTES = 5 * 1024 * 1024


def test_committed_artifacts_meet_size_split_and_metric_gates() -> None:
    card = load_model_card(ARTIFACT_DIR)
    metadata = card["metadata"]
    metrics = card["metrics"]
    dataset = metadata["dataset"]
    split = metadata["split"]
    demo_path = ARTIFACT_DIR / DEMO_BATCH_FILE

    assert metadata["is_stub"] is False
    assert (ARTIFACT_DIR / MODEL_FILE).stat().st_size <= MAX_MODEL_BYTES
    assert demo_path.stat().st_size <= MAX_DEMO_BYTES
    assert dataset["rows_raw"] == dataset["rows_after_dedup"] + dataset["duplicates_removed"]
    assert (
        sum(split[name]["rows"] for name in ("train", "validation", "test"))
        == dataset["rows_after_dedup"]
    )
    assert (
        sum(split[name]["fraud_count"] for name in ("train", "validation", "test"))
        == dataset["fraud_count"]
    )
    assert split["train"]["time_end"] < split["validation"]["time_start"]
    assert split["validation"]["time_end"] < split["test"]["time_start"]
    assert split["validation"]["fraud_count"] >= 60
    assert split["test"]["fraud_count"] >= 60
    assert metrics["evaluation_split"] == "test"
    assert metrics["average_precision"]["bootstrap_samples"] >= 1000
    policies = {item["policy"] for item in metrics["policy_comparison"]["policies"]}
    assert policies == {
        "flag_nothing",
        "amount_rule",
        "probability_rule",
        "expected_loss_rule",
    }

    demo = pd.read_csv(demo_path)
    assert 0 < len(demo) <= 10_000
    assert "Class" in demo
    assert demo["Time"].is_monotonic_increasing


def test_committed_demo_matches_direct_model_predictions() -> None:
    model = FraudModel.load(ARTIFACT_DIR)
    demo = pd.read_csv(ARTIFACT_DIR / DEMO_BATCH_FILE)

    with TestClient(create_app(Settings(artifact_dir=ARTIFACT_DIR))) as client:
        card = client.get("/api/v1/model")
        assert card.status_code == 200
        assert card.json() == load_model_card(ARTIFACT_DIR)

        created = client.post("/api/v1/batches/demo")
        assert created.status_code == 201
        summary_response = client.get(f"/api/v1/batches/{created.json()['batch_id']}/summary")
        assert summary_response.status_code == 200
        summary = summary_response.json()
        assert summary["transaction_count"] == 10_000
        assert summary["flagged_count"] == 19
        assert summary["expected"] == {
            "baseline_loss": 656.73,
            "policy_loss": 404.17,
            "net_savings": 252.57,
        }
        assert summary["realized"] == {
            "baseline_loss": 752.9,
            "policy_loss": 492.21,
            "net_savings": 260.69,
            "fraud_count": 19,
            "caught_fraud_count": 4,
            "missed_fraud_count": 15,
            "precision": 0.210526,
            "recall": 0.210526,
        }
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
