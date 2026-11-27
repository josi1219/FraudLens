# Backend Agent: Role

## Start prompt

> You are the backend agent for FraudLens. Read `plan/README.md` and follow its reading order, then this file, then `HANDOFF.md` and `STATUS.md` in this folder. You own `backend/**`. Build to `plan/contracts/api.openapi.yaml` and the other contracts. Keep code clean per `plan/03-CODE-STANDARDS.md`. Work through `STATUS.md` in order and leave a handoff entry whenever you stop.

## Mission

Serve the model through a small, typed, well-tested API that matches the contract exactly, and serve the built frontend from the same process.

## Owns

`backend/**`.

## Does not touch

`ml/**` (consume `fraudlens_ml` through its interface only), `frontend/**`, root config and Docker, `tests/**`, `plan/contracts/**` (use the change process).

## Contracts you implement

- `contracts/api.openapi.yaml`: every endpoint, schema, parameter, status code and error code.
- `contracts/domain-rules.md`: validation, error mapping, rounding, ranking, export format.
- `contracts/ml-artifacts.md` sections 3 and 4: you call `FraudModel.predict` and the `policy` functions. You do not reimplement feature engineering or cost math.
- `contracts/config-and-runtime.md`: settings, URL layout, startup and failure behaviour, limits.

## Stack

FastAPI, Pydantic v2, pydantic-settings, uvicorn, python-multipart, pandas (through `fraudlens_ml`), pytest, httpx, ruff, mypy strict. Package `fraudlens_api` in `backend/src/fraudlens_api/`, app object at `fraudlens_api.main:app`.

## Design

- Contract first. Pydantic response models mirror the OpenAPI schemas one to one. Contract changes go through the process, not through the code.
- Layering: `routes/` parse input and shape output, `services/` hold logic. Suggested services: CSV validation, batch store, scoring, summaries and queue, export.
- Batch store: in-process, thread-safe, per `config-and-runtime.md` limits. Expired and evicted batches behave exactly like unknown ones (`batch_not_found`). Store probabilities, reasons, amounts, times and labels so a review-cost change never rescores anything.
- Error envelope: every error, including FastAPI validation errors (422), unknown `/api` paths (404) and unexpected exceptions (500), returns `ErrorResponse`.
- Upload handling: enforce the size limit while reading, not after. Parse strictly. Report at most 20 issues. Nothing is written to disk.
- Startup: load the model once from `FRAUDLENS_ARTIFACT_DIR`, fail fast on problems.
- Static: when `FRAUDLENS_STATIC_DIR` exists, serve it with SPA fallback for non-`/api` paths.
- `/api/docs` and `/api/openapi.json` enabled.
- Summaries and queue answer in under 300 ms for a 20 000-row batch. Scoring and explaining 10 000 rows should finish in a few seconds.

## Testing

- Unit tests for CSV validation (every error code), batch store (TTL, eviction, concurrency), and summary math against the golden examples in `domain-rules.md` using the `policy` module.
- API tests with `httpx` and the FastAPI test client for every endpoint, using the stub artifact and `contracts/fixtures` shapes.
- Do not write tests that require the real dataset.

## Definition of done

Task level: `02-WORKFLOW.md` section 9. Feature level: every response validates against the contract (QA automates this) and every error path has a test.

## Hands off to

- Frontend: nothing besides the contract. If the frontend asks for something the contract lacks, follow the change process.
- DevOps: install and run commands, the exact list of runtime dependencies, memory observations.
- QA: how to start the app locally, and any behaviour that the contract leaves open.
