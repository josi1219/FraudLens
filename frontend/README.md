# FraudLens Frontend

Single-page React application for uploading transaction batches, tuning the manual review cost threshold, inspecting per-transaction TreeSHAP reasons, and viewing the model card.

## Setup

Requires Node.js 26 LTS (`.nvmrc`) and `npm`.

```powershell
cd frontend
npm ci
```

## Run

- Mock mode (uses MSW handlers backed by `src/mocks/fixtures/`):

```powershell
npm run dev:mock
```

- Proxy mode (expects the FastAPI backend on `http://localhost:8000`):

```powershell
npm run dev
```

- Production build (outputs to `dist/`, mocks disabled):

```powershell
npm run build
```

## Test and checks

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
```

Regenerate TypeScript API types when `plan/contracts/api.openapi.yaml` changes:

```powershell
npm run api:types
```

## Structure

- `src/api/` — OpenAPI-generated `schema.d.ts`, `openapi-fetch` client, server-waking tracker, error parser, and TanStack Query hooks (the only directory that performs network calls).
- `src/app/` — Router, layout shell, stub-model and server-waking banners, and 404 page.
- `src/features/upload/` — Upload & demo landing page (`/`) and contract error renderer.
- `src/features/review/` — Review dashboard (`/batches/:batchId`), debounced slider, expected vs realized summary cards, sortable/paginated queue table, row detail drawer, CSV export, and expired batch view.
- `src/features/model/` — Model card (`/model`) with evaluation metrics, Recharts curves, comparison tables, and limitations.
- `src/components/` — Shared presentational primitives (`Banner`, `MetricCard`, `DataState`).
- `src/lib/` — Number/time formatting (`format.ts`), constants, debounce/title hooks, and download helpers.
- `src/mocks/` — Contract fixtures and MSW handlers for browser mock mode and Vitest.

## Key decisions

- **No cost math in the browser**: changing the review-cost slider debounces for 250 ms and re-queries `/summary` and `/queue`; previous data remains visible during refreshes.
- **Generated contract types**: `src/api/schema.d.ts` is generated from `plan/contracts/api.openapi.yaml` and committed so Docker builds stay self-contained inside `frontend/`.
- **Single formatting module**: every currency, rate, probability, and elapsed-time value (`Day N HH:MM`) passes through `src/lib/format.ts`.
