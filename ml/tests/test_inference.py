import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import pytest

from fraudlens_ml.artifacts import MODEL_FILE, ArtifactError, load_model_card
from fraudlens_ml.features import build_features
from fraudlens_ml.inference import FraudModel
from fraudlens_ml.schema import INPUT_COLUMNS, MODEL_FEATURES


@pytest.fixture(scope="module")
def model(stub_artifact_dir: Path) -> FraudModel:
    return FraudModel.load(stub_artifact_dir)


@pytest.fixture(scope="module")
def demo_batch(stub_artifact_dir: Path) -> pd.DataFrame:
    return pd.read_csv(stub_artifact_dir / "demo_batch.csv")


def test_probabilities_are_calibrated_floats_in_input_order(
    model: FraudModel, demo_batch: pd.DataFrame
) -> None:
    result = model.predict(demo_batch)

    assert result.probabilities.shape == (len(demo_batch),)
    assert result.probabilities.dtype == np.float64
    assert ((result.probabilities >= 0) & (result.probabilities <= 1)).all()


def test_reasons_are_top_k_sorted_by_absolute_contribution(
    model: FraudModel, demo_batch: pd.DataFrame
) -> None:
    result = model.predict(demo_batch.head(50), top_k=3)

    assert len(result.reasons) == 50
    for reasons in result.reasons:
        assert len(reasons) == 3
        magnitudes = [abs(reason.contribution) for reason in reasons]
        assert magnitudes == sorted(magnitudes, reverse=True)
        assert {reason.feature for reason in reasons} <= set(MODEL_FEATURES)


def test_reason_value_is_the_model_feature_value(
    model: FraudModel, demo_batch: pd.DataFrame
) -> None:
    row = demo_batch.head(1)
    features = build_features(row).iloc[0]

    reason = model.predict(row).reasons[0][0]

    assert reason.value == pytest.approx(features[reason.feature])


def test_predict_ignores_extra_columns_and_does_not_mutate_input(
    model: FraudModel, demo_batch: pd.DataFrame
) -> None:
    with_label = demo_batch.head(20).copy()
    snapshot = with_label.copy()

    labelled = model.predict(with_label).probabilities
    unlabelled = model.predict(with_label[INPUT_COLUMNS]).probabilities

    np.testing.assert_array_equal(labelled, unlabelled)
    pd.testing.assert_frame_equal(with_label, snapshot)


def test_predict_is_deterministic(model: FraudModel, demo_batch: pd.DataFrame) -> None:
    first = model.predict(demo_batch.head(100))
    second = model.predict(demo_batch.head(100))

    np.testing.assert_array_equal(first.probabilities, second.probabilities)
    assert first.reasons == second.reasons


def test_concurrent_predictions_match_sequential_predictions(
    model: FraudModel, demo_batch: pd.DataFrame
) -> None:
    rows = demo_batch.head(100)
    expected = model.predict(rows)

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(model.predict, [rows, rows]))

    for result in results:
        np.testing.assert_array_equal(result.probabilities, expected.probabilities)
        assert result.reasons == expected.reasons


def test_predict_rejects_missing_columns(model: FraudModel, demo_batch: pd.DataFrame) -> None:
    with pytest.raises(ValueError, match="V14"):
        model.predict(demo_batch.drop(columns=["V14"]))


def test_contributions_sum_to_the_raw_model_score(
    stub_artifact_dir: Path, demo_batch: pd.DataFrame
) -> None:
    booster = joblib.load(stub_artifact_dir / MODEL_FILE)["booster"]
    features = build_features(demo_batch.head(200))

    contributions = booster.predict(features, pred_contrib=True)
    raw_scores = booster.predict(features, raw_score=True)

    np.testing.assert_allclose(contributions.sum(axis=1), raw_scores, atol=1e-6)


def test_load_fails_naming_the_missing_file(stub_artifact_dir: Path, tmp_path: Path) -> None:
    incomplete = tmp_path / "artifacts"
    shutil.copytree(stub_artifact_dir, incomplete)
    (incomplete / "metrics.json").unlink()

    with pytest.raises(ArtifactError, match="metrics.json"):
        FraudModel.load(incomplete)


def test_model_card_returns_metadata_and_metrics_as_stored(stub_artifact_dir: Path) -> None:
    card = load_model_card(stub_artifact_dir)

    assert card["metadata"]["is_stub"] is True
    assert card["metadata"]["model_version"] == "0.0.0-stub"
    assert card["metrics"]["evaluation_split"] == "test"
