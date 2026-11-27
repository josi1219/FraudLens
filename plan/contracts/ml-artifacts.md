# ML Artifact and Python Interface Contract

Contract version: 1.0.0. Producer: ML agent. Consumers: backend (runtime), frontend (through `GET /api/v1/model`), QA (validation), DevOps (packaging).

## 1. Package

`ml/` is an installable Python package named `fraudlens-ml`, import name `fraudlens_ml`, source in `ml/src/fraudlens_ml/`.

- Backend installs it with `pip install ./ml` (editable in dev).
- Runtime dependencies are limited to `numpy`, `pandas`, `scikit-learn`, `lightgbm`, `joblib`. The inference path must not import `shap`, `matplotlib`, `jupyter` or anything else used only for training. Training-only dependencies go in an optional `train` extra.
- Per-row explanations use LightGBM `predict(..., pred_contrib=True)` (TreeSHAP). The `shap` package may be used in training only to cross-check this.
- Exact library versions are pinned in `ml/requirements.txt`. The runtime image uses the same Python minor version as training (3.13). Artifacts are only guaranteed to load with the pinned versions.

## 2. Artifact directory

Location in the repo: `ml/artifacts/current/`. It is committed to git so the Docker build never needs the raw dataset. In the container it is copied to `/app/artifacts` (see `config-and-runtime.md`).

| File | Content | Budget |
|---|---|---|
| `model.joblib` | Opaque to everyone except `fraudlens_ml`. Must contain only standard Python, numpy, scikit-learn and LightGBM objects. No pickled classes from this repository. | ≤ 25 MB |
| `metadata.json` | Must validate against `ModelMetadata` in `api.openapi.yaml`. | small |
| `metrics.json` | Must validate against `ModelMetrics` in `api.openapi.yaml`. | small |
| `demo_batch.csv` | Demo input, section 5. | ≤ 5 MB |

`GET /api/v1/model` returns `{"metadata": <metadata.json>, "metrics": <metrics.json>}` without transformation.

## 3. Inference interface

Module `fraudlens_ml.inference`. Names and signatures are the contract. Internals are free.

```python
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
    @classmethod
    def load(cls, artifact_dir: Path) -> "FraudModel": ...

    def predict(self, transactions: pd.DataFrame, top_k: int = 5) -> ScoringResult: ...
```

Rules:

- `transactions` has the columns listed in `metadata.input_columns` (`Time`, `V1`…`V28`, `Amount`). Extra columns, including `Class`, are ignored. Missing columns raise `ValueError`.
- Feature engineering lives inside `predict`. Callers never reimplement it.
- `probabilities` is a float64 array of shape `(n,)`, calibrated, in `[0, 1]`, in input row order.
- `reasons` has `n` lists. Each has at most `top_k` entries, sorted by `abs(contribution)` descending, and every `feature` is one of `metadata.model_features`. `Reason.value` is the model-feature value for that row.
- `predict` is vectorised, does not mutate its input, is deterministic, and is safe to call from several threads on one loaded instance.
- `load` fails with a clear exception when a file is missing or `metadata.json` does not match the model.
- Scoring 20 000 rows with explanations must take under 10 seconds on 1 vCPU.

Artifact helper, module `fraudlens_ml.artifacts`:

```python
def load_model_card(artifact_dir: Path) -> dict[str, Any]: ...
```

Returns `{"metadata": ..., "metrics": ...}` exactly as stored.

## 4. Policy interface

Module `fraudlens_ml.policy`. It is the only implementation of the cost math in `domain-rules.md`. Backend imports it and must not reimplement it. ML uses the same functions for evaluation.

```python
def expected_loss(probabilities: np.ndarray, amounts: np.ndarray) -> np.ndarray: ...

def flag_by_expected_loss(expected_losses: np.ndarray, review_cost: float) -> np.ndarray: ...

def expected_costs(
    probabilities: np.ndarray, amounts: np.ndarray, flagged: np.ndarray, review_cost: float
) -> ExpectedCosts: ...

def realized_costs(
    labels: np.ndarray, amounts: np.ndarray, flagged: np.ndarray, review_cost: float
) -> RealizedCosts: ...
```

`ExpectedCosts` and `RealizedCosts` are frozen dataclasses whose field names equal the keys of the schemas of the same name in `api.openapi.yaml`, with unrounded floats. `flag_by_expected_loss` returns a boolean array and uses `>=`. The golden examples in `domain-rules.md` section 7 are unit tests in `ml/tests/`.

## 5. Demo batch

`demo_batch.csv` follows the input schema in `domain-rules.md` and includes the `Class` column.

- Real artifacts: one contiguous time window taken from the test split, at most 10 000 rows, rows kept in time order and never resampled, so the fraud rate is the real one. The selection rule is written in `metadata.limitations` or `ml/README.md`.
- Stub artifacts: synthetic rows with the same columns, about 2 000 rows.
- The model must never have been trained on the demo rows.

## 6. Stub artifacts (milestone M1)

So that backend, frontend and QA can integrate before the real model exists, the ML agent first publishes stub artifacts:

- Command: `python -m fraudlens_ml.stub` writes a complete artifact directory from synthetic data with the real column schema. It needs no dataset download.
- `metadata.is_stub` is `true` and `model_version` is `0.0.0-stub`.
- The inference and policy modules are real from this point on. Only the model quality is fake.
- Backend and frontend must work unchanged when the stub is replaced by the real artifact.

## 7. Real artifacts (milestone M3)

- Command: `python -m fraudlens_ml.train` reads `data/raw/creditcard.csv` (or downloads it, see `ml/README.md`) and rewrites `ml/artifacts/current/`. Same seed gives the same artifacts.
- `metadata.is_stub` is `false`, `model_version` follows semver, and any later re-export bumps it.
- Dataset sources: OpenML data id 1597 (`creditcard`, parquet at `https://data.openml.org/datasets/0000/1597/dataset_1597.pq`) or the Kaggle copy `mlg-ulb/creditcardfraud`. The ML agent verifies that `Time` is present in whichever source is used, because OpenML marks `Time` as a row id attribute. The `data_sha256` of the file used is recorded in `metadata.json`.
- Primary model family: LightGBM. Any other family needs a contract change request.

## 8. Quality gates for the real artifact

QA checks every item before M3 is accepted. Evidence lives in `metrics.json`, `metadata.json` or `ml/README.md`.

1. Exact duplicate rows removed before splitting, with counts in `metadata.dataset`.
2. Chronological split. Train `time_end` < validation `time_start` < test `time_end`. No random split anywhere in the pipeline.
3. Test and validation each hold enough fraud cases to be meaningful. Target at least 60 each. The split ratio may move within 60/20/20 and 70/15/15 and is recorded.
4. The test split is used once for final reporting. All selection and threshold fitting uses train and validation only.
5. Average precision is the primary metric. ROC-AUC is reported for reference only. A bootstrap confidence interval is reported for average precision.
6. Baselines and the final model are compared in `model_comparison`: logistic regression with class weighting and the LightGBM model, at minimum.
7. Resampling, if used, happens inside training folds only.
8. Probabilities are calibrated on the validation split, with Brier score before and after.
9. `policy_comparison` and `cost_sweep` cover `flag_nothing`, `amount_rule`, `probability_rule` and `expected_loss_rule`, with `amount_rule` and `probability_rule` parameters fitted on validation. Whichever policy wins is reported as is.
10. Sum of `pred_contrib` values equals the raw model score for a sample of rows, and this is tested.
11. `limitations` states at least: anonymised features, two days of 2013 data, small number of frauds, no drift handling, demo only.
12. Artifact size budgets in section 2 are respected.
