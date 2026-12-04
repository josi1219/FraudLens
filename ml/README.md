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

The committed LightGBM uses fixed hyperparameters without class weighting and
validation early stopping; the sigmoid calibrator and policy thresholds are
fitted on validation. A focused, development-only time-aware comparison of
class-weighting strategies is summarized below; there has been no broad
hyperparameter search.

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

The [EDA and model walkthrough](notebooks/01_eda.ipynb) contains saved
exploration output for data quality, imbalance, amount and time patterns,
baseline comparison, calibration, cost policies, and a TreeSHAP example. It
is a learning and exploration artifact, not a separate source of production
metrics. Its split search uses test fraud counts, so it shares the selection
limitation described above.

## Development-only imbalance comparison

Run `python ml/scripts/time_aware_imbalance.py` from the repository root to
compare unweighted LightGBM with square-root and full negative/positive
`scale_pos_weight` on three expanding time windows inside the committed
training rows. No validation or test labels are used by the comparison. The
weights are recalculated from each fold's training labels.

| Weighting | Mean fold AP | Fold AP standard deviation |
|---|---:|---:|
| Unweighted | 0.783004 | 0.079081 |
| Square-root ratio | 0.786188 | 0.081669 |
| Full ratio | 0.335031 | 0.287362 |

The 0.0032 mean-AP difference between square-root weighting and no weighting
is small relative to fold-to-fold variation; full-ratio weighting performed
substantially worse. This exploratory result does not justify changing the
committed unweighted model. Fold validation AP also serves for early stopping,
so these means are model-selection signals, not independent performance
estimates. These are uncalibrated ranking comparisons; a weighted candidate
would need a fold-safe calibration evaluation before any policy use. The
historical training window was itself defined by a label-informed split
choice; this comparison does not fix that limitation.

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
