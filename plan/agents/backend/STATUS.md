# Backend Agent: Status

Statuses: `todo`, `in_progress`, `blocked`, `done`. Windows are hours after kickoff. Update when a task changes state.

| ID | Task | Depends on | Window | Status |
|---|---|---|---|---|
| BE-01 | Scaffold `backend/`: `pyproject.toml`, settings, app factory, health endpoint, logging, ruff, mypy, pytest | none | H+0 to H+2 | done |
| BE-02 | Error envelope: handlers for validation, unknown `/api` paths and unexpected errors, all as `ErrorResponse` | BE-01 | H+1 to H+3 | done |
| BE-03 | Pydantic schemas mirroring `api.openapi.yaml` | BE-01 | H+1 to H+3 | done |
| BE-04 | CSV validation service covering every error code and the 20-issue cap, with unit tests | BE-02 | H+2 to H+5 | done |
| BE-05 | Batch store: thread-safe, TTL, max batches, eviction, with unit tests | BE-01 | H+2 to H+5 | done |
| BE-06 | Model loading at startup and `GET /api/v1/model` using the stub artifact (available from M1) | ML-03 | H+4 to H+6 | done |
| BE-07 | `POST /batches`, `POST /batches/demo`, `GET /demo/sample.csv`, scoring service | BE-04, BE-05, BE-06 | H+5 to H+9 | done |
| BE-08 | `GET /summary` and `GET /queue` through `fraudlens_ml.policy`, with golden-example tests. **Milestone M2** | BE-07 | H+8 to H+10 | done |
| BE-09 | `GET /export` in the contract CSV format | BE-08 | H+10 to H+12 | done |
| BE-10 | `POST /score` with the 1000-transaction limit | BE-06 | H+12 to H+14 | done |
| BE-11 | Static file serving with SPA fallback, `/api/docs`, same-origin behaviour | BE-01 | H+10 to H+13 | done |
| BE-12 | Performance check with 20 000 rows, memory check with 10 stored batches, tuning if over budget | BE-09 | H+14 to H+18 | todo |
| BE-13 | Switch to the real artifact, fix integration issues, hardening of limits and error paths | ML-11 | H+20 to H+26 | todo |
| BE-14 | `backend/README.md` and final handoff | BE-13 | H+26 to H+28 | todo |

Notes
- Until M1, work against `contracts/fixtures` and a hand-built fake of the `FraudModel` interface.
