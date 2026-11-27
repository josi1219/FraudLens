# ML Agent: Handoff

Newest entry first. Add a new entry at the top every time you stop or pause. Write for an agent with no context.

## Entry template

```
### <yyyy-mm-dd hh:mm> | <session label>
- Done:
- In progress (state, files, what is left):
- Next, in order:
- Decisions and why:
- Blockers and questions:
- Contract impact: none | REQ-xxx | CR-xxx
- How to verify (exact commands):
```

---

### 2026-11-28 00:47 | planner (deployment and performance)
- Done: validated the real model card against the OpenAPI component and checked the demo flow in the container. `FraudModel.predict` now requests one LightGBM thread to avoid oversubscription. Scores and contributions matched exactly on 1,000 real demo rows; concurrent predictions have a test.
- Performance: the original model took 126.2 s for 20,000 rows with explanations in a one-CPU container; limiting prediction threads reduced this to 83.1 s, still exceeding the 10 s contract. The backend computes explanations only for queue or export rows. Docker held ten 20,000-row batches at 307.4 MiB after the threading change.
- Experiments: a smaller 197-tree, 15-leaf model with learning rate 0.03 reached validation AP 0.791 versus 0.812 for the current model, and computed contributions for 2,000 rows in 0.679 s on one CPU. It was not evaluated on the test set, tested at 20,000 rows or exported. This is a quality/speed trade-off, not an accepted replacement.
- Decision: the lead chose to retain the current model and document the explanation-speed limitation rather than replace it with a lower-validation-AP compact model. M3 quality acceptance remains open because the 10-second target is not met.
- How to verify: `.\scripts\test.ps1 -Area ml`; build the image and run the inference benchmark with Docker limited to one CPU.

### 2026-11-27 22:10 | planner (real model trained, M3)
- Done: `python -m fraudlens_ml.train` ran on the real ULB data (`data/raw/creditcard.parquet`, 284,807 rows, 1,081 exact duplicates removed, 473 frauds left). Artifacts in `ml/artifacts/current` are real (`is_stub` false, version 1.0.0); retraining reproduced the same metrics. The EDA notebook, tuning and OpenAPI artifact validation remain outstanding.
- Results: test AP 0.793 (95% CI 0.694 to 0.881), ROC-AUC 0.980, Brier 0.000477 uncalibrated and 0.000451 calibrated. Logistic baseline test AP 0.721. At review cost 5 on the test split, `expected_loss_rule` saves 3,762.91, `probability_rule` 3,594.62 and `amount_rule` loses 1,293.08 (net savings against flagging nothing, loss 6,498.62).
- Split: the train share is searched from 0.70 down to 0.60 in steps of 0.005 and the largest smallest-evaluation-fraud-count wins, ties going to the larger train share. Result 188,680 / 47,522 / 47,524 rows, 350 / 61 / 62 frauds. The ratio is recorded through per-split rows in `metadata.json` and named in `limitations`. The choice looks only at fraud counts, never at model scores.
- Sizes: `model.joblib` 1.2 MB, `demo_batch.csv` 3.3 MB (10,000 rows, 19 frauds), `metrics.json` 25 KB.
- Next, in order: ML-12 (`ml/README.md` with the table above). ML-13 on request.
- Decisions and why: no hyperparameter search (see STATUS notes). The demo batch is the first 10,000 rows of the test split, so it is a real time-ordered slice and not hand-picked. Split selection uses test label counts, so the test window is not independent of label-based design decisions; this limits interpretation of the reported metrics.
- Blockers and questions: none.
- Contract impact: none beyond 1.0.1.
- How to verify: `cd ml; ..\.venv\Scripts\python.exe -m pytest`, then `cd ..\backend; ..\.venv\Scripts\python.exe -m pytest` (backend tests generate stub artifacts; use the live smoke test for the real model).

### 2026-11-27 21:30 | planner (took over ML directly)
- Done: ML-01 to ML-03. `ml/` package with policy, rounding, inference, artifacts, stub and the full training pipeline (`pipeline.py`, `train.py`). 31 tests pass, ruff and mypy strict are clean. Stub artifacts are committed in `ml/artifacts/current`.
- In progress: ML-04 onward. The pipeline code exists and is exercised on synthetic data only. It has never run on the real dataset.
- Next, in order: download `data/raw/creditcard.parquet` (`python -m fraudlens_ml.train` does it from OpenML, or resume the ranged download), confirm the `Time` column exists, check at least 60 frauds in validation and test, run `python -m fraudlens_ml.train`, then check the quality gates in `ml-artifacts.md` section 8.
- Decisions and why:
  - `chronological_split` breaks ties in `Time` by every other column so the split does not depend on input row order.
  - `FraudModel.predict(top_k=0)` skips `pred_contrib`; the backend scores whole batches that way and explains only the rows it shows.
  - Added `fraudlens_ml.rounding` as the single half-up helper and a `py.typed` marker so the backend type-checks against the package.
- Blockers and questions: network is slow (about 300 KB/s), so the 73 MB dataset takes several minutes.
- Contract impact: see `contracts/CHANGELOG.md` 1.0.1 (`rounding`, `top_k=0`).
- How to verify: `cd ml; ..\.venv\Scripts\python.exe -m pytest` and `..\.venv\Scripts\python.exe -m mypy`.

### Kickoff | planner
- Done: contracts, plan and this brief are written and validated. The OpenAPI spec is valid, fixtures match their schemas.
- In progress: nothing started in `ml/`.
- Next, in order: ML-01 to ML-03 first. Backend and frontend wait for the stub artifact (M1, H+4).
- Decisions and why:
  - LightGBM `pred_contrib` for explanations, no `shap` at runtime, to fit a 512 MB host.
  - Expected-loss flagging rule needs calibrated probabilities, so calibration is mandatory.
  - Python 3.13 matches the lead's machine. The runtime image must match.
- Blockers and questions: the lead needs to install Node.js (frontend only). Not an ML blocker.
- Contract impact: none.
- How to verify: `python -m fraudlens_ml.stub` once ML-03 is done.
