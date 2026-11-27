from dataclasses import dataclass


@dataclass(frozen=True)
class SplitPart:
    rows: int
    fraud_count: int
    time_start: float
    time_end: float


@dataclass(frozen=True)
class SplitInfo:
    strategy: str
    train: SplitPart
    validation: SplitPart
    test: SplitPart


@dataclass(frozen=True)
class DatasetInfo:
    name: str
    source_url: str
    rows_raw: int
    duplicates_removed: int
    rows_after_dedup: int
    fraud_count: int
    fraud_rate: float


@dataclass(frozen=True)
class ModelMetadata:
    model_version: str
    is_stub: bool
    trained_at: str
    algorithm: str
    calibration_method: str
    dataset: DatasetInfo
    split: SplitInfo
    input_columns: list[str]
    model_features: list[str]
    default_review_cost: float
    random_seed: int
    data_sha256: str
    library_versions: dict[str, str]
    limitations: list[str]


@dataclass(frozen=True)
class Interval:
    value: float
    ci_low: float
    ci_high: float
    bootstrap_samples: int


@dataclass(frozen=True)
class BrierScore:
    uncalibrated: float
    calibrated: float


@dataclass(frozen=True)
class ModelComparison:
    model: str
    selected: bool
    validation_average_precision: float
    test_average_precision: float


@dataclass(frozen=True)
class PrecisionRecallPoint:
    recall: float
    precision: float


@dataclass(frozen=True)
class CalibrationBin:
    mean_predicted: float
    fraction_positive: float
    count: int


@dataclass(frozen=True)
class FeatureImportance:
    feature: str
    mean_abs_contribution: float


@dataclass(frozen=True)
class PolicyResult:
    policy: str
    description: str
    flagged_count: int
    caught_fraud_count: int
    missed_fraud_count: int
    precision: float | None
    recall: float | None
    policy_loss: float
    net_savings: float


@dataclass(frozen=True)
class PolicyComparison:
    review_cost: float
    baseline_loss: float
    policies: list[PolicyResult]


@dataclass(frozen=True)
class SweepSavings:
    amount_rule: float
    probability_rule: float
    expected_loss_rule: float


@dataclass(frozen=True)
class CostSweepPoint:
    review_cost: float
    net_savings: SweepSavings


@dataclass(frozen=True)
class ModelMetrics:
    average_precision: Interval
    roc_auc: float
    brier_score: BrierScore
    model_comparison: list[ModelComparison]
    precision_recall_curve: list[PrecisionRecallPoint]
    calibration_curve: list[CalibrationBin]
    feature_importance: list[FeatureImportance]
    policy_comparison: PolicyComparison
    cost_sweep: list[CostSweepPoint]
    evaluation_split: str = "test"
