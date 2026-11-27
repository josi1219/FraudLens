from dataclasses import dataclass

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

MAX_BOOSTING_ROUNDS = 800
EARLY_STOPPING_ROUNDS = 50


@dataclass(frozen=True)
class TrainedModel:
    booster: lgb.Booster
    calibrator: LogisticRegression


def train_booster(
    train_features: pd.DataFrame,
    train_labels: np.ndarray,
    validation_features: pd.DataFrame,
    validation_labels: np.ndarray,
    seed: int,
) -> lgb.Booster:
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
        "seed": seed,
        "deterministic": True,
        "force_row_wise": True,
        "num_threads": 1,
        "verbosity": -1,
    }
    train_set = lgb.Dataset(train_features, label=train_labels)
    validation_set = lgb.Dataset(validation_features, label=validation_labels, reference=train_set)
    trained = lgb.train(
        params,
        train_set,
        num_boost_round=MAX_BOOSTING_ROUNDS,
        valid_sets=[validation_set],
        callbacks=[lgb.early_stopping(EARLY_STOPPING_ROUNDS, verbose=False)],
    )
    return lgb.Booster(model_str=trained.model_to_string(num_iteration=trained.best_iteration))


def fit_sigmoid_calibrator(raw_scores: np.ndarray, labels: np.ndarray) -> LogisticRegression:
    calibrator = LogisticRegression(C=1e6, max_iter=1000)
    return calibrator.fit(raw_scores.reshape(-1, 1), labels)


def calibrate(calibrator: LogisticRegression, raw_scores: np.ndarray) -> np.ndarray:
    return np.asarray(calibrator.predict_proba(raw_scores.reshape(-1, 1))[:, 1], dtype="float64")


def train_logistic_baseline(
    train_features: pd.DataFrame, train_labels: np.ndarray, seed: int
) -> Pipeline:
    baseline = make_pipeline(
        StandardScaler(),
        LogisticRegression(class_weight="balanced", max_iter=2000, random_state=seed),
    )
    return baseline.fit(train_features, train_labels)


def baseline_average_precision(
    baseline: Pipeline, features: pd.DataFrame, labels: np.ndarray
) -> float:
    return float(average_precision_score(labels, baseline.predict_proba(features)[:, 1]))
