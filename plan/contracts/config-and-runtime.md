# Runtime and Configuration Contract

Contract version: 1.0.0. Producers: backend (settings), DevOps (image and deploy). Consumers: everyone.

## 1. Toolchain

| Tool | Version | Pinned in |
|---|---|---|
| Python | 3.13 | `.python-version`, Docker base `python:3.13-slim` |
| Node.js | current LTS | `.nvmrc` |
| Package managers | `pip` with a venv, `npm` | lock files committed (`frontend/package-lock.json`) |
| Dev OS | Windows 11, PowerShell. No script may require `make` or bash. | |
| CI and production OS | Linux | |

LightGBM needs `libgomp1` in the Debian slim image. DevOps installs it.

## 2. Single-container deployment

One image serves the API and the built frontend.

```
/app
├── artifacts/   copy of ml/artifacts/current
├── static/      frontend production build (Vite dist)
└── site-packages: fraudlens_ml, fraudlens_api and pinned dependencies
```

- Start command: `uvicorn fraudlens_api.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1`
- Exactly one worker. Batches live in process memory, so more than one worker breaks the API.
- Non-root user in the image.
- Health check: `GET /api/v1/health`.
- The image must not contain the raw dataset, `.git`, `node_modules`, notebooks or tests.
- Target image size under 1 GB. Target memory under 450 MB with 10 batches of 20 000 rows loaded, so it fits a 512 MB free tier.

## 3. URL layout

| Path | Served by |
|---|---|
| `/api/v1/*` | API, per `api.openapi.yaml` |
| `/api/docs` | Swagger UI (FastAPI) |
| `/api/openapi.json` | Generated OpenAPI of the running app |
| `/assets/*`, `/favicon.*` and other files in `static/` | static files |
| any other path that does not start with `/api` | `static/index.html` (SPA fallback) |

Unknown `/api/*` paths return 404 JSON with the `ErrorResponse` shape, never `index.html`.

Frontend routes:

| Route | Page |
|---|---|
| `/` | Upload and demo |
| `/batches/:batchId` | Review dashboard |
| `/model` | Model card |

The frontend calls the API with relative URLs only (`/api/v1/...`). No CORS is configured in production. In development Vite runs on port 5173 and proxies `/api` to `http://localhost:8000`.

## 4. Environment variables

All optional. Defaults make the container work with no configuration, except `PORT`, which hosting platforms set.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8000` | Listening port. Read by the start command. |
| `FRAUDLENS_ARTIFACT_DIR` | `/app/artifacts` in the image, `ml/artifacts/current` in dev | Artifact directory. |
| `FRAUDLENS_STATIC_DIR` | `/app/static` in the image, unset in dev | When the directory exists the API serves it. |
| `FRAUDLENS_LOG_LEVEL` | `INFO` | Python logging level. |
| `FRAUDLENS_MAX_UPLOAD_MB` | `10` | Upload size limit. |
| `FRAUDLENS_MAX_ROWS` | `20000` | Rows per batch limit. |
| `FRAUDLENS_MAX_BATCHES` | `10` | Batches kept in memory. The oldest is evicted first. |
| `FRAUDLENS_BATCH_TTL_MINUTES` | `60` | Batch lifetime. Expired batches answer `batch_not_found`. |

`POST /api/v1/score` accepts at most 1000 transactions. This limit is fixed in the contract.

Settings are read once at startup in `fraudlens_api.settings`. No other module reads `os.environ`.

## 5. Startup and failure behaviour

- The model is loaded once at startup. If the artifact directory is missing or invalid the process exits non-zero with a message that names the path. It does not start in a degraded state.
- Logs go to stdout, one line per event, plain text with `key=value` pairs. Log level comes from the environment. No uploaded data is logged.
- Unhandled exceptions return `500` with `ErrorResponse` code `internal_error` and no stack trace.
- Uploaded data is never written to disk. It exists only in memory until it expires or is evicted.

## 6. Commands every area must support

Exact script names are owned by DevOps (`scripts/`) and documented in the root README. These capabilities must exist and work on Windows PowerShell:

| Capability | Result |
|---|---|
| set up all environments | venv with `ml` and `backend` installed, `npm ci` in `frontend` |
| generate stub artifacts | `python -m fraudlens_ml.stub` |
| train real artifacts | `python -m fraudlens_ml.train` |
| run dev servers | backend on 8000, frontend on 5173 |
| run all tests and linters | one command per area plus one for everything |
| build and run the image | Docker image reachable on `http://localhost:8000` |
| smoke test a URL | checks health, model, demo batch, summary and queue |
