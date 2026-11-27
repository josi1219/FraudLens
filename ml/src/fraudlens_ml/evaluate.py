import numpy as np
from sklearn.metrics import average_precision_score, precision_recall_curve

from fraudlens_ml.report import CalibrationBin, FeatureImportance, Interval, PrecisionRecallPoint

BOOTSTRAP_SAMPLES = 1000
MAX_CURVE_POINTS = 200
CALIBRATION_QUANTILES = [0.0, 0.5, 0.8, 0.9, 0.95, 0.98, 0.99, 0.995, 0.998, 1.0]


def average_precision_interval(
    labels: np.ndarray, probabilities: np.ndarray, seed: int
) -> Interval:
    generator = np.random.default_rng(seed)
    scores = np.empty(BOOTSTRAP_SAMPLES)
    for index in range(BOOTSTRAP_SAMPLES):
        sample = generator.integers(0, len(labels), len(labels))
        scores[index] = average_precision_score(labels[sample], probabilities[sample])
    return Interval(
        value=float(average_precision_score(labels, probabilities)),
        ci_low=float(np.percentile(scores, 2.5)),
        ci_high=float(np.percentile(scores, 97.5)),
        bootstrap_samples=BOOTSTRAP_SAMPLES,
    )


def precision_recall_points(
    labels: np.ndarray, probabilities: np.ndarray
) -> list[PrecisionRecallPoint]:
    precision, recall, _ = precision_recall_curve(labels, probabilities)
    keep = np.unique(np.linspace(0, len(recall) - 1, MAX_CURVE_POINTS).astype(int))
    return [PrecisionRecallPoint(float(recall[i]), float(precision[i])) for i in keep]


def calibration_bins(labels: np.ndarray, probabilities: np.ndarray) -> list[CalibrationBin]:
    edges = np.quantile(probabilities, CALIBRATION_QUANTILES)
    bins: list[CalibrationBin] = []
    for low, high, is_last in zip(edges[:-1], edges[1:], [False] * 8 + [True], strict=True):
        in_bin = (probabilities >= low) & (
            (probabilities <= high) if is_last else (probabilities < high)
        )
        if in_bin.any():
            bins.append(
                CalibrationBin(
                    mean_predicted=float(probabilities[in_bin].mean()),
                    fraction_positive=float(labels[in_bin].mean()),
                    count=int(in_bin.sum()),
                )
            )
    return bins


def rank_feature_importance(
    contributions: np.ndarray, features: list[str]
) -> list[FeatureImportance]:
    mean_abs = np.abs(contributions).mean(axis=0)
    order = np.argsort(-mean_abs, kind="stable")
    return [FeatureImportance(features[i], float(mean_abs[i])) for i in order]
