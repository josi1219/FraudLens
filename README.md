# FraudLens

FraudLens is a portfolio demonstration for an analyst reviewing transaction
fraud. It scores a CSV, ranks transactions by expected loss, explains the
flags, and compares estimated and label-based costs.

**Demo only:** there is no authentication or production data protection. Do
not upload real customer or payment-card data. The example uses publicly
available, anonymised data; the model is not suitable for real fraud decisions.

## What it does

- Upload a CSV of up to 10 MB and 20,000 rows, or load the included demo.
- Set a review cost; the API flags a transaction when its estimated fraud
  probability times its amount is at least that cost.
- Inspect the ranked queue, feature contributions, and flagged CSV export.
- Compare expected and, when labels are present, realised costs.
- Explore model performance, calibration, baselines, and limitations.

## Results

The current LightGBM artifact was trained on the
[Worldline and ULB credit-card dataset](https://www.openml.org/d/1597).
After removing exact duplicates, it contains 283,726 transactions and
473 frauds. The chronological test split has 47,524 transactions and
62 frauds.

| Test result | Value |
|---|---:|
| Average precision | 0.793 |
| Average precision, bootstrap 95% interval | 0.694–0.881 |
| ROC-AUC (reference) | 0.980 |
| Logistic regression average precision | 0.721 |
| Brier score, before / after calibration | 0.000477 / 0.000451 |

With a hypothetical $5 review cost, the expected-loss rule's realised
test-set savings are $3,762.91 against reviewing nothing. It flags 60
transactions, catching 20 of the 62 frauds. These are simulated results
under simplified cost assumptions, not business savings.

The train/validation/test boundaries were chosen using fraud counts in both
evaluation windows. Test labels therefore influenced split selection, even
though test transactions were not used to fit the model. The uncertainty
interval does not account for that choice. Two days of 2013 data, anonymous
features, and a small fraud count further limit generalisation. See the
[ML notes](ml/README.md).

## Run locally

Requires Windows PowerShell, Python 3.13, and Node.js 26. From the repository
root:

```powershell
.\scripts\setup.ps1
.\scripts\dev.ps1
```

Open `http://localhost:5173`; the API documentation is at
`http://localhost:8000/api/docs`. Press Ctrl+C to stop the dev servers. The
committed model and demo data are sufficient for inference; downloading the
training data is not required.

```powershell
.\scripts\test.ps1
.\scripts\lint.ps1
```

Each accepts `-Area ml`, `-Area backend`, or `-Area frontend` to run a single
area. See [deployment](docs/deployment.md) for Docker and Render instructions.
No live deployment has been verified yet.

## Design

React and Vite call a FastAPI service on the same origin. The API loads the
LightGBM and calibration artifacts once, stores batches in memory, and uses
the shared ML policy module for cost calculations. Predictions do not require
the training dataset. Exactly one worker is required; batches expire or are
evicted and do not survive a restart.

The repository is organised into [frontend](frontend/), [backend](backend/),
[ML](ml/), [scripts](scripts/), and [contracts and handoffs](plan/). The
contracts and agent handoffs document how the areas integrate.
