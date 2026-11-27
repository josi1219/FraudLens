from dataclasses import dataclass
from datetime import UTC, datetime
from importlib.metadata import version
from platform import python_version

import numpy as np
import pandas as pd
from scipy.special import expit
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score

from fraudlens_ml.data import ChronologicalSplit, chronological_split
from fraudlens_ml.evaluate import (
    average_precision_interval,
    calibration_bins,
    precision_recall_points,
    rank_feature_importance,
)
from fraudlens_ml.features import build_features
from fraudlens_ml.modeling import (
    TrainedModel,
    baseline_average_precision,
    calibrate,
    fit_sigmoid_calibrator,
    train_booster,
    train_logistic_baseline,
)
from fraudlens_ml.policy_evaluation import ScoredSplit, compare_policies, sweep_review_costs
from fraudlens_ml.report import (
    BrierScore,
    DatasetInfo,
    ModelComparison,
    ModelMetadata,
    ModelMetrics,
    SplitInfo,
    SplitPart,
)
from fraudlens_ml.schema import (
    DEFAULT_REVIEW_COST,
    INPUT_COLUMNS,
    LABEL_COLUMN,
    MODEL_FEATURES,
)

TRACKED_LIBRARIES = ["numpy", "pandas", "scikit-learn", "lightgbm", "joblib"]


@dataclass(frozen=True)
class PipelineSettings:
    model_version: str
    is_stub: bool
    dataset_name: str
    source_url: str
    data_sha256: str
    limitations: list[str]
    demo_rows: int
    seed: int = 42


@dataclass(frozen=True)
class BuiltArtifacts:
    model: TrainedModel
    metadata: ModelMetadata
    metrics: ModelMetrics
    demo_batch: pd.DataFrame


def build_artifacts(transactions: pd.DataFrame, settings: PipelineSettings) -> BuiltArtifacts:
    deduplicated = transactions.drop_duplicates()
    split = chronological_split(deduplicated)
    train_x, validation_x, test_x = (
        build_features(part) for part in (split.train, split.validation, split.test)
    )
    train_y, validation_y, test_y = (
        part[LABEL_COLUMN].to_numpy() for part in (split.train, split.validation, split.test)
    )

    booster = train_booster(train_x, train_y, validation_x, validation_y, settings.seed)
    validation_raw = np.asarray(booster.predict(validation_x, raw_score=True))
    calibrator = fit_sigmoid_calibrator(validation_raw, validation_y)
    test_raw = np.asarray(booster.predict(test_x, raw_score=True))

    validation_scored = ScoredSplit(
        validation_y, split.validation["Amount"].to_numpy(), calibrate(calibrator, validation_raw)
    )
    test_scored = ScoredSplit(
        test_y, split.test["Amount"].to_numpy(), calibrate(calibrator, test_raw)
    )
    baseline = train_logistic_baseline(train_x, train_y, settings.seed)
    contributions = np.asarray(booster.predict(test_x, pred_contrib=True))[:, :-1]

    metrics = _build_metrics(
        validation_scored,
        test_scored,
        test_raw,
        contributions,
        baseline_scores=(
            baseline_average_precision(baseline, validation_x, validation_y),
            baseline_average_precision(baseline, test_x, test_y),
        ),
        seed=settings.seed,
    )
    metadata = _build_metadata(settings, transactions, deduplicated, split)
    demo_batch = split.test.iloc[: settings.demo_rows][[*INPUT_COLUMNS, LABEL_COLUMN]]
    return BuiltArtifacts(TrainedModel(booster, calibrator), metadata, metrics, demo_batch)


def _build_metrics(
    validation: ScoredSplit,
    test: ScoredSplit,
    test_raw: np.ndarray,
    contributions: np.ndarray,
    baseline_scores: tuple[float, float],
    seed: int,
) -> ModelMetrics:
    interval = average_precision_interval(test.labels, test.probabilities, seed)
    validation_ap = float(average_precision_score(validation.labels, validation.probabilities))
    return ModelMetrics(
        average_precision=interval,
        roc_auc=float(roc_auc_score(test.labels, test.probabilities)),
        brier_score=BrierScore(
            uncalibrated=float(brier_score_loss(test.labels, expit(test_raw))),
            calibrated=float(brier_score_loss(test.labels, test.probabilities)),
        ),
        model_comparison=[
            ModelComparison("logistic_regression", False, *baseline_scores),
            ModelComparison("lightgbm", True, validation_ap, interval.value),
        ],
        precision_recall_curve=precision_recall_points(test.labels, test.probabilities),
        calibration_curve=calibration_bins(test.labels, test.probabilities),
        feature_importance=rank_feature_importance(contributions, MODEL_FEATURES),
        policy_comparison=compare_policies(validation, test, DEFAULT_REVIEW_COST),
        cost_sweep=sweep_review_costs(validation, test),
    )


def _build_metadata(
    settings: PipelineSettings,
    raw: pd.DataFrame,
    deduplicated: pd.DataFrame,
    split: ChronologicalSplit,
) -> ModelMetadata:
    fraud_count = int(deduplicated[LABEL_COLUMN].sum())
    return ModelMetadata(
        model_version=settings.model_version,
        is_stub=settings.is_stub,
        trained_at=datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        algorithm="LightGBM gradient boosted trees",
        calibration_method="sigmoid",
        dataset=DatasetInfo(
            name=settings.dataset_name,
            source_url=settings.source_url,
            rows_raw=len(raw),
            duplicates_removed=len(raw) - len(deduplicated),
            rows_after_dedup=len(deduplicated),
            fraud_count=fraud_count,
            fraud_rate=round(fraud_count / len(deduplicated), 6),
        ),
        split=SplitInfo(
            strategy="chronological",
            train=_split_part(split.train),
            validation=_split_part(split.validation),
            test=_split_part(split.test),
        ),
        input_columns=INPUT_COLUMNS,
        model_features=MODEL_FEATURES,
        default_review_cost=DEFAULT_REVIEW_COST,
        random_seed=settings.seed,
        data_sha256=settings.data_sha256,
        library_versions={
            "python": python_version(),
            **{name: version(name) for name in TRACKED_LIBRARIES},
        },
        limitations=settings.limitations,
    )


def _split_part(frame: pd.DataFrame) -> SplitPart:
    return SplitPart(
        rows=len(frame),
        fraud_count=int(frame[LABEL_COLUMN].sum()),
        time_start=float(frame["Time"].min()),
        time_end=float(frame["Time"].max()),
    )
