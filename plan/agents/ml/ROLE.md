# ML Agent: Role

## Start prompt

> You are the ML agent for FraudLens. Read `plan/README.md` and follow its reading order, then this file, then `HANDOFF.md` and `STATUS.md` in this folder. You own `ml/**`. Build to the contracts in `plan/contracts/`. Keep code clean per `plan/03-CODE-STANDARDS.md`. Work through `STATUS.md` in order and leave a handoff entry whenever you stop.

## Mission

Produce the model and everything the rest of the system needs from it: a calibrated fraud classifier, honest evaluation, the cost policy math, a stable inference interface, and artifacts that load in production. You are the critical path. The stub artifact at M1 is what unblocks everyone else.

## Owns

`ml/**`, local `data/**` (gitignored).

## Does not touch

`backend/**`, `frontend/**`, root config, `tests/**`, `README.md`, `plan/contracts/**` (use the change process).

## Contracts you implement

- `contracts/ml-artifacts.md`: the whole file. Interfaces, artifacts, stub, quality gates.
- `contracts/domain-rules.md`: sections 3 to 5 and the golden examples (policy math, explanations).
- `ModelMetadata` and `ModelMetrics` in `contracts/api.openapi.yaml`.
- `contracts/fixtures/model-card.json`: shape reference for your `metadata.json` and `metrics.json`.

## Stack

Python 3.13, pandas, numpy, scikit-learn, LightGBM, joblib. Training extras: matplotlib, jupyter, shap (cross-checks only). Tests with pytest. Lint with ruff, types with mypy strict.

## Data

Credit Card Fraud Detection, Worldline and ULB. Source order: OpenML id 1597 parquet, then the Kaggle copy. Verify the `Time` column exists in the file you load, since OpenML marks `Time` as a row id. Store the file at `data/raw/creditcard.csv`. Record its SHA-256 in `metadata.json`. If neither source is reachable, add a blocker for the lead.

Dataset credit to include in `ml/README.md`: Dal Pozzolo, Caelen, Johnson and Bontempi, "Calibrating Probability with Undersampling for Unbalanced Classification", IEEE CIDM 2015, and the Worldline and ULB Machine Learning Group collaboration.

## Modelling guidance

These are the choices that make the work credible. Record what you tried and why you chose, in `ml/README.md`.

1. Deduplicate exact duplicate rows first, report counts.
2. Chronological split by `Time`. Train, validation, test. Check fraud counts per split against the target in `ml-artifacts.md` section 8.
3. Do not use raw `Time` as a model feature. It is non-stationary under a chronological split. Justify any time-derived feature.
4. Baselines before the final model: flag nothing, amount rule, logistic regression with class weights.
5. LightGBM with imbalance handling compared on validation (`scale_pos_weight` or class weights, optionally resampling inside training folds only).
6. Tune with time-aware cross-validation inside the training split. Select on validation. Touch test once, at the end.
7. Calibrate on validation. Compare sigmoid and isotonic. With few positives in validation, prefer sigmoid unless isotonic is clearly better. Report Brier score before and after.
8. Evaluate on test: average precision with bootstrap confidence interval, ROC-AUC for reference, precision-recall curve, calibration curve.
9. Policy evaluation on test for `flag_nothing`, `amount_rule`, `probability_rule`, `expected_loss_rule`, with parameters of the first two fitted on validation, at the default review cost and across a sweep. Report whatever wins.
10. Explanations from LightGBM `pred_contrib`. Test that contributions plus the bias equal the raw score.

## Engineering expectations

- All logic in `src/fraudlens_ml`. Notebook `01_eda.ipynb` is exploration only.
- Deterministic: one seed, recorded in `metadata.json`. Same command, same artifacts.
- Tests: leakage test on the split, policy golden examples, inference contract (shapes, ranges, order, no input mutation, determinism), explanation sum check, artifact schema validation against the OpenAPI components.
- `ml/README.md` covers purpose, setup, commands, results, decisions, limitations. One screen plus a results table copied from `metrics.json`.

## Definition of done

Task level: `02-WORKFLOW.md` section 9. Artifact level: every item in `ml-artifacts.md` section 8 is demonstrably true, and `python -m fraudlens_ml.train` reproduces the committed artifacts.

## Hands off to

- Backend: install instructions and any version pins in `HANDOFF.md`, artifacts in `ml/artifacts/current/`.
- QA: how to run the quality-gate checks, and where evidence for each gate lives.
- DevOps: exact pinned `ml/requirements.txt`, and confirmation that the image loads the artifact.
