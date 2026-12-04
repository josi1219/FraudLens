"""Compare LightGBM imbalance weights with expanding-window CV on training rows."""

import json
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score
from sklearn.model_selection import TimeSeriesSplit

from fraudlens_ml.data import load_transactions
from fraudlens_ml.features import build_features
from fraudlens_ml.schema import INPUT_COLUMNS, LABEL_COLUMN

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "data" / "raw" / "creditcard.parquet"
ARTIFACT_DIR = ROOT / "ml" / "artifacts" / "current"
FOLDS = 3
MAX_BOOSTING_ROUNDS = 800
EARLY_STOPPING_ROUNDS = 50


def _training_rows() -> pd.DataFrame:
    metadata = json.loads((ARTIFACT_DIR / "metadata.json").read_text(encoding="utf-8"))
    train_rows = int(metadata["split"]["train"]["rows"])
    train_time_end = float(metadata["split"]["train"]["time_end"])
    transactions = load_transactions(DATA_PATH)
    training = transactions.loc[transactions["Time"] <= train_time_end].drop_duplicates()
    tie_breakers = [column for column in INPUT_COLUMNS if column != "Time"]
    training = training.sort_values(["Time", *tie_breakers], kind="stable").reset_index(drop=True)
    if len(training) != train_rows:
        raise ValueError("The local data does not reproduce the committed train-window row count.")
    if training.empty or training[LABEL_COLUMN].nunique() != 2:
        raise ValueError("The committed training window must contain both classes.")
    return training


def _folds(training: pd.DataFrame) -> list[tuple[pd.DataFrame, pd.DataFrame]]:
    unique_times = training["Time"].drop_duplicates().to_numpy()
    splitter = TimeSeriesSplit(n_splits=FOLDS)
    folds = []
    for train_indices, validation_indices in splitter.split(unique_times):
        train_end = unique_times[train_indices[-1]]
        validation_start = unique_times[validation_indices[0]]
        validation_end = unique_times[validation_indices[-1]]
        train = training.loc[training["Time"] <= train_end]
        validation = training.loc[
            training["Time"].between(validation_start, validation_end, inclusive="both")
        ]
        if train["Time"].max() >= validation["Time"].min():
            raise ValueError("A time-aware fold overlaps on timestamp.")
        if train[LABEL_COLUMN].nunique() != 2 or validation[LABEL_COLUMN].sum() == 0:
            raise ValueError("Every fold needs both training classes and validation fraud cases.")
        folds.append((train, validation))
    return folds


def _compare(training: pd.DataFrame) -> pd.DataFrame:
    records: list[dict[str, float | int | str]] = []
    for fold_number, (train, validation) in enumerate(_folds(training), start=1):
        train_features = build_features(train)
        validation_features = build_features(validation)
        train_labels = train[LABEL_COLUMN].to_numpy(dtype="int64")
        validation_labels = validation[LABEL_COLUMN].to_numpy(dtype="int64")
        negative_count = int((train_labels == 0).sum())
        positive_count = int((train_labels == 1).sum())
        imbalance_ratio = negative_count / positive_count
        weights = {
            "unweighted": 1.0,
            "sqrt_ratio": float(np.sqrt(imbalance_ratio)),
            "full_ratio": imbalance_ratio,
        }

        print(
            f"Fold {fold_number}: train={len(train):,} rows/{positive_count} frauds; "
            f"validation={len(validation):,} rows/{int(validation_labels.sum())} frauds"
        )
        for strategy, scale_pos_weight in weights.items():
            params = {
                "objective": "binary",
                "metric": "average_precision",
                "learning_rate": 0.05,
                "num_leaves": 31,
                "min_child_samples": 20,
                "feature_fraction": 0.8,
                "bagging_fraction": 0.8,
                "bagging_freq": 1,
                "lambda_l2": 1.0,
                "seed": 42,
                "deterministic": True,
                "force_row_wise": True,
                "num_threads": 1,
                "verbosity": -1,
                "scale_pos_weight": scale_pos_weight,
            }
            train_set = lgb.Dataset(train_features, label=train_labels)
            validation_set = lgb.Dataset(
                validation_features, label=validation_labels, reference=train_set
            )
            model = lgb.train(
                params,
                train_set,
                num_boost_round=MAX_BOOSTING_ROUNDS,
                valid_sets=[validation_set],
                callbacks=[
                    lgb.early_stopping(EARLY_STOPPING_ROUNDS, verbose=False),
                ],
            )
            scores = model.predict(
                validation_features,
                num_iteration=model.best_iteration,
                num_threads=1,
            )
            average_precision = float(average_precision_score(validation_labels, scores))
            records.append(
                {
                    "strategy": strategy,
                    "fold": fold_number,
                    "average_precision": average_precision,
                    "best_iteration": int(model.best_iteration),
                    "scale_pos_weight": scale_pos_weight,
                }
            )
            print(
                f"  {strategy:12s} AP={average_precision:.6f} "
                f"best_iteration={model.best_iteration} "
                f"scale_pos_weight={scale_pos_weight:.2f}"
            )
    return pd.DataFrame(records)


def main() -> None:
    if not DATA_PATH.is_file():
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")
    training = _training_rows()
    print(
        "Development-only experiment: selects the historical training time window "
        "before deduplication; validation/test labels are not used in the comparison."
    )
    results = _compare(training)
    summary = (
        results.groupby("strategy")["average_precision"]
        .agg(["mean", "std"])
        .rename(columns={"mean": "mean_fold_ap", "std": "fold_ap_std"})
        .sort_values("mean_fold_ap", ascending=False)
    )
    print("\nMean fold average precision (selection signal, not an independent test estimate):")
    print(summary.to_string(float_format=lambda value: f"{value:.6f}"))


if __name__ == "__main__":
    main()
