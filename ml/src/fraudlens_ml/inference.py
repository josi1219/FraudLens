from dataclasses import dataclass
from pathlib import Path

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

from fraudlens_ml.artifacts import (
    METADATA_FILE,
    MODEL_FILE,
    ArtifactError,
    read_json,
    require_artifact_files,
)
from fraudlens_ml.features import build_features
from fraudlens_ml.modeling import calibrate
from fraudlens_ml.schema import INPUT_COLUMNS, MODEL_FEATURES


@dataclass(frozen=True)
class Reason:
    feature: str
    value: float
    contribution: float


@dataclass(frozen=True)
class ScoringResult:
    probabilities: np.ndarray
    reasons: list[list[Reason]]


class FraudModel:
    def __init__(self, booster: lgb.Booster, calibrator: LogisticRegression) -> None:
        self._booster = booster
        self._calibrator = calibrator

    @classmethod
    def load(cls, artifact_dir: Path) -> "FraudModel":
        require_artifact_files(artifact_dir)
        metadata = read_json(artifact_dir / METADATA_FILE)
        payload = joblib.load(artifact_dir / MODEL_FILE)
        booster, calibrator = payload["booster"], payload["calibrator"]
        if metadata["input_columns"] != INPUT_COLUMNS:
            raise ArtifactError(
                f"{artifact_dir / METADATA_FILE} input_columns do not match the package"
            )
        if metadata["model_features"] != MODEL_FEATURES or booster.feature_name() != MODEL_FEATURES:
            raise ArtifactError(f"{artifact_dir} model features do not match metadata.json")
        return cls(booster, calibrator)

    def predict(self, transactions: pd.DataFrame, top_k: int = 5) -> ScoringResult:
        features = build_features(transactions)
        raw_scores = np.asarray(
            self._booster.predict(features, raw_score=True, num_threads=1), dtype="float64"
        )
        probabilities = np.clip(calibrate(self._calibrator, raw_scores), 0.0, 1.0)
        if top_k == 0:
            return ScoringResult(probabilities, [[] for _ in range(len(features))])
        contributions = np.asarray(
            self._booster.predict(features, pred_contrib=True, num_threads=1)
        )[:, :-1]
        return ScoringResult(probabilities, _top_reasons(features, contributions, top_k))


def _top_reasons(
    features: pd.DataFrame, contributions: np.ndarray, top_k: int
) -> list[list[Reason]]:
    values = features.to_numpy()
    order = np.argsort(-np.abs(contributions), axis=1, kind="stable")[:, :top_k]
    return [
        [
            Reason(
                MODEL_FEATURES[column],
                float(values[row, column]),
                float(contributions[row, column]),
            )
            for column in order[row]
        ]
        for row in range(len(features))
    ]
