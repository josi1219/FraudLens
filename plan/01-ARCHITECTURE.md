# Architecture

## 1. System

```
 Browser (React SPA)
   │  relative URLs /api/v1/*
   ▼
 ┌──────────────────────────── one container ────────────────────────────┐
 │  FastAPI (fraudlens_api)                                               │
 │   ├─ routes ── validation ── batch store (in memory, TTL)             │
 │   ├─ static files + SPA fallback (frontend build)                     │
 │   └─ imports fraudlens_ml                                             │
 │        ├─ inference.FraudModel   probabilities + TreeSHAP reasons     │
 │        ├─ policy                 expected loss, costs, flagging       │
 │        └─ artifacts              model card loading                   │
 │  /app/artifacts: model.joblib, metadata.json, metrics.json, demo CSV  │
 └────────────────────────────────────────────────────────────────────────┘

 Offline, on the developer machine:
   data/raw/creditcard.csv ──▶ python -m fraudlens_ml.train ──▶ ml/artifacts/current/ (committed)
```

## 2. Request flow: upload

1. Frontend posts the CSV to `POST /api/v1/batches`.
2. Backend enforces size and row limits, parses and validates against `domain-rules.md`.
3. Backend calls `FraudModel.predict`, computes `expected_loss = p x amount`, stores the scored frame in the batch store under a random `batch_id`.
4. Frontend navigates to `/batches/{id}` and requests `summary` and `queue` for the current review cost.
5. Moving the slider only re-requests `summary` and `queue`. Nothing is rescored. The batch store holds probabilities and reasons, so a request costs a vectorised comparison and a sort.

## 3. Repository layout

```
Project1/
├── plan/                       this folder: plan, contracts, agent briefs
├── ml/                         owner: ML
│   ├── pyproject.toml
│   ├── requirements.txt        pinned
│   ├── README.md
│   ├── src/fraudlens_ml/       data, split, features, models, calibration, policy, evaluate,
│   │                           inference, artifacts, train, stub
│   ├── notebooks/              01_eda.ipynb only
│   ├── tests/
│   └── artifacts/current/      committed artifacts
├── backend/                    owner: Backend
│   ├── pyproject.toml
│   ├── README.md
│   ├── src/fraudlens_api/      main, settings, schemas, errors, routes/, services/
│   └── tests/
├── frontend/                   owner: Frontend
│   ├── package.json
│   ├── README.md
│   └── src/                    api/, app/, features/{upload,review,model}/, components/, lib/, mocks/
├── tests/                      owner: QA   contract/, e2e/ (Playwright), performance/
├── docs/                       owner: QA   assets/, talking-points.md   (deployment.md: DevOps)
├── scripts/                    owner: DevOps   PowerShell dev scripts, smoke test
├── data/raw/                   gitignored dataset
├── Dockerfile, .dockerignore, render.yaml, .github/workflows/
├── README.md                   owner: QA
└── LICENSE, .gitignore, .gitattributes, .editorconfig, .python-version, .nvmrc
```

## 4. Design decisions

| Decision | Why | Consequence |
|---|---|---|
| Contract first | Five agents work in parallel. The OpenAPI file and fixtures let each side build before the other exists. | Contract changes follow the process in `02-WORKFLOW.md`. |
| Decision math in `fraudlens_ml.policy` | One implementation, used by evaluation and by the API. The numbers in the model card and in the live app cannot disagree. | Backend never reimplements cost math. |
| Expected-loss rule instead of a single probability cutoff | A $9 fraud and a $900 fraud should not share a threshold. The rule is the cost-optimal decision when probabilities are calibrated. | Calibration is mandatory. The model card compares it against simpler rules honestly. |
| LightGBM with `pred_contrib` | Native TreeSHAP with no `numba` or `shap` import at runtime, keeping memory low for a 512 MB host. | Model family is fixed unless the lead approves a change. |
| Artifacts committed to git | The image builds without the 150 MB dataset. Small budget, enforced by QA. | Each re-export is a visible commit with a version bump. |
| In-memory batch store, single worker | No database to run, migrate or secure. Uploaded data never touches disk. | Batches vanish on restart or after the TTL. The UI handles `batch_not_found` gracefully. |
| Server-side summaries | One source of truth for the cost math and the export. | The slider is debounced and the backend must answer within 300 ms. |
| Single container | One deploy target, same origin, no CORS. | The image builds the frontend and bundles the API. |
| Chronological split | A random split leaks future patterns and overstates performance. | Fewer fraud cases per split, so intervals are reported. |

## 5. Build pipeline

Multi-stage Dockerfile owned by DevOps.

1. Node stage: `npm ci`, `npm run build`, output `dist`.
2. Python stage on `python:3.13-slim`: install `libgomp1`, `pip install ./ml ./backend` from pinned requirements, copy `ml/artifacts/current` to `/app/artifacts`, copy `dist` to `/app/static`, run as a non-root user.

Runtime details are in `contracts/config-and-runtime.md`.
