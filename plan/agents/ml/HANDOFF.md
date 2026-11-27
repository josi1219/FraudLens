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
