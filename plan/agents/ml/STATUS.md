# ML Agent: Status

Statuses: `todo`, `in_progress`, `blocked`, `done`. Windows are hours after kickoff. Update when a task changes state.

| ID | Task | Depends on | Window | Status |
|---|---|---|---|---|
| ML-01 | Scaffold `ml/` package: `pyproject.toml`, pinned `requirements.txt`, src layout, ruff, mypy, pytest config | none | H+0 to H+1.5 | done |
| ML-02 | Implement `fraudlens_ml.policy` with golden-example tests, and `fraudlens_ml.inference` and `artifacts` against the contract | ML-01 | H+1 to H+3 | done |
| ML-03 | `python -m fraudlens_ml.stub`: synthetic stub artifacts that satisfy the full contract, `is_stub` true. **Milestone M1** | ML-02 | H+2 to H+4 | done |
| ML-04 | Data module: download or load, verify `Time`, deduplicate, record SHA-256. EDA notebook with imbalance, amount and time by class, duplicates | ML-01 | H+2 to H+6 | in_progress (EDA notebook not written) |
| ML-05 | Chronological split with leakage tests and per-split fraud counts | ML-04 | H+5 to H+7 | done |
| ML-06 | Baselines: flag nothing, amount rule, class-weighted logistic regression, validation average precision | ML-05 | H+6 to H+8 | done |
| ML-07 | LightGBM with imbalance handling comparison and time-aware CV tuning | ML-06 | H+8 to H+13 | in_progress (see notes) |
| ML-08 | Calibration on validation, Brier before and after, calibration curve | ML-07 | H+13 to H+15 | done |
| ML-09 | Test evaluation: average precision with bootstrap interval, PR curve, four-policy comparison, cost sweep | ML-08 | H+15 to H+17 | done |
| ML-10 | Explanations through `pred_contrib`, global importance, sum-check test | ML-07 | H+13 to H+16 | done |
| ML-11 | Export real artifacts and demo batch, validate against OpenAPI components, check size budgets. **Milestone M3** | ML-09, ML-10 | H+17 to H+20 | in_progress (performance target and QA pending) |
| ML-12 | `ml/README.md` with results table, decisions and limitations | ML-11 | H+20 to H+23 | done |
| ML-13 | Integration support: fix issues found by backend, frontend or QA. Re-export only with a version bump | ML-11 | H+20 to H+30 | todo |

Notes
- ML-07: fixed LightGBM parameters with early stopping on validation average precision. Time-aware CV and an imbalance-handling comparison have not been performed.
- The split is selected using validation and test label counts, so the final test window is not fully independent of label-based design decisions. This limits the interpretation of the reported test metrics.
- The lead chose to keep the current model despite the unmet 20,000-row explanation speed target; document the limitation rather than silently relaxing the contract.
- Real model v1.0.0: test AP 0.793 (95% CI 0.694 to 0.881), ROC-AUC 0.980, split 188,680 / 47,522 / 47,524 rows with 350 / 61 / 62 frauds. Logistic baseline test AP 0.721.
- Hard deadline for ML-11 was H+20. If tuning is not finished, export the best passing model and list what remains in `HANDOFF.md`.
