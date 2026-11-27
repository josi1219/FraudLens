# Backend Agent: Handoff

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

### 2026-11-27 21:30 | planner (took over backend directly)
- Done: BE-01 to BE-11 against the stub artifact. 64 tests pass, ruff and mypy strict are clean, and a live uvicorn run answered health, demo batch, summary, export and docs. The earlier off-contract draft was discarded.
- In progress: nothing.
- Next, in order: BE-12 (20 000-row timing and 10-batch memory check, measured idle RSS is about 184 MB with one 2 000-row batch), then BE-13 once the real artifact lands, then BE-14 README.
- Decisions and why:
  - One FastAPI app with an `APIRouter(prefix="/api/v1")`, no sub-app mount, so every error goes through the same handlers.
  - Services live in `app.state.services` and are read through the `get_services` dependency.
  - A batch keeps only the input frame, probabilities and labels. Reasons are computed for the visible page or the flagged export rows only.
  - `MultiPartParser.spool_max_size` is raised above the upload limit so uploads never spool to disk.
- Blockers and questions: none.
- Contract impact: CHANGELOG 1.0.1 (`not_found` error code, reason rounding).
- How to verify: `cd backend; ..\.venv\Scripts\python.exe -m pytest`, then `uvicorn fraudlens_api.main:app --port 8000` from the repo root with `FRAUDLENS_ARTIFACT_DIR=ml/artifacts/current`.

### Kickoff | planner
- Done: contracts, plan and this brief are written and validated.
- In progress: nothing started in `backend/`.
- Next, in order: BE-01 to BE-05 do not depend on the model. Start there. The stub artifact arrives at M1 (H+4).
- Decisions and why:
  - Batches stay in memory with a single worker, so there is no database. Uploaded data never touches disk.
  - Cost math is imported from `fraudlens_ml.policy`. Reimplementing it is a defect.
  - Summaries are computed server-side so the app and the export share one definition.
- Blockers and questions: none.
- Contract impact: none.
- How to verify: once BE-01 is done, `GET http://localhost:8000/api/v1/health`.
