# FraudLens ML

The committed artifact is a LightGBM fraud model with sigmoid calibration.
The API uses `fraudlens_ml.inference.FraudModel` for scoring and
`fraudlens_ml.policy` for cost calculations.

## Data and evaluation

The [Worldline and ULB credit-card dataset](https://www.openml.org/d/1597)
contains two days of anonymised European card transactions from 2013. The
pipeline removes 1,081 duplicate rows from 284,807 rows, leaving 473 frauds
in 283,726 transactions.

| Split | Rows | Frauds |
|---|---:|---:|
| Train | 188,680 | 350 |
| Validation | 47,522 | 61 |
| Test | 47,524 | 62 |

The split is chronological. Candidate train fractions from 60% to 70% in
0.5-percentage-point increments are compared using the smaller fraud count in
validation and test; ties favour a larger training set. This uses test labels
to choose a boundary, so the resulting test evaluation is not fully
independent of label-based design decisions.

LightGBM uses fixed hyperparameters and validation early stopping; the sigmoid
calibrator and policy thresholds are fitted on validation. There has been no
time-aware cross-validation or systematic imbalance-handling comparison.

| Test metric | Result |
|---|---:|
| LightGBM average precision | 0.792584 |
| Average precision, bootstrap 95% interval | 0.693992–0.880978 |
| Logistic regression average precision | 0.720580 |
| ROC-AUC | 0.979610 |
| Brier, uncalibrated / calibrated | 0.000477 / 0.000451 |

The bootstrap interval describes variation within the chosen test window; it
does not account for the split-selection process. At a $5 review cost, the
expected-loss rule flags 60 rows, catches 20 frauds, and estimates realised
savings of $3,762.91 against flagging nothing. This cost model ignores customer
friction and is not evidence of real-world savings.

Feature contributions describe the underlying LightGBM model's log-odds,
not percentage points. Features V1–V28 are anonymised. The demo is the first
10,000 rows of the chronological test split; it was not used for training.
There is no drift monitoring or retraining in the application.

## Training and checks

Run setup from the repository root as described in the [root README](../README.md).
Training requires the public dataset and can download it if it is absent. To
avoid overwriting the committed model while experimenting:

```powershell
.\.venv\Scripts\python.exe -m fraudlens_ml.train --output data\candidate --model-version 1.0.1
.\scripts\test.ps1 -Area ml
.\scripts\lint.ps1 -Area ml
```

Pass `--data data\raw\creditcard.parquet` or a CSV path to select a local file.
Metadata records the input SHA-256, versions, split counts, and limitations.
Published re-exports require a new model version and full evaluation.

The current model has not met the contract's target of scoring 20,000 rows
with explanations in under 10 seconds on one CPU: a container benchmark took
83.1 seconds. Batch upload avoids this cost by calculating explanations only
for displayed or exported flags.
