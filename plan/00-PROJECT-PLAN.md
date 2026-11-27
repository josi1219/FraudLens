# FraudLens: Project Plan

Working name: **FraudLens**. A 36-hour build, developed in parallel by five agents, shipped as one public container.

Kickoff (H+0): ____________ (fill in when the agents start). Ship target: H+34. Buffer: H+34 to H+36.

## 1. One-line pitch

> Upload card transactions and get a cost-optimised fraud review queue, with a reason for every flag.

## 2. Users

**Primary: fraud analyst or risk-ops lead at a small payment processor, fintech or online shop.**
- Has more transactions than the team can review and a known cost per manual review.
- Needs three things: which transactions to review first, why each one was flagged, and proof that the review budget is well spent.
- Does not care about the algorithm. Cares about money saved and time wasted.

**Secondary: a recruiter, interviewer or freelance client opening the portfolio link.**
- Gives it two minutes. The demo must work with one click and no setup.
- Wants to see an engineer who ships a complete, deployed, well-reasoned product.

Design consequence: the first screen offers **Load demo data** as prominently as upload.

## 3. Problem framing

A missed fraud costs the transaction amount. A review costs a fixed amount of analyst time. The model must decide per transaction whether a review is worth it.

Rule used everywhere: flag when `fraud_probability x amount >= review_cost`. This needs calibrated probabilities, which is why calibration is a requirement and not an extra. Full definitions are in `contracts/domain-rules.md`.

## 4. Features

Only these. Anything else needs the lead's approval.

| ID | Feature | Priority | Acceptance criteria | Owners |
|---|---|---|---|---|
| F1 | Upload or demo | P0 | Drag-and-drop or pick a CSV, or click **Load demo data**. Invalid files show specific errors with row and column. Limits are stated on screen. Demo to results in under 10 s on the deployed instance, cold start excluded. | FE, BE |
| F2 | Scoring | P0 | Every transaction gets a calibrated fraud probability. | ML, BE |
| F3 | Review queue | P0 | Flagged transactions ranked by expected loss, paginated and sortable. Each row shows the top 3 reasons. A detail drawer shows the top 5 reasons as a chart. | FE, BE, ML |
| F4 | Review cost control | P0 | Slider for review cost (default $5). Summary cards and queue update in under 1 s. Shows expected savings versus reviewing nothing, and realized savings when the upload has labels. | FE, BE |
| F5 | Model card page | P1 | Dataset and split, average precision with confidence interval, model comparison, precision-recall curve, calibration plot, policy comparison table, savings versus review cost chart, feature importance, limitations. | FE, ML |
| F6 | Export | P1 | Download the flagged queue for the current review cost as CSV. | FE, BE |
| F7 | Public API | P2 | `POST /api/v1/score` for up to 1000 transactions. Interactive docs at `/api/docs`. | BE |
| F8 | Deployment | P0 | One Docker image, public HTTPS URL, health check, demo works with no setup. | DevOps |

### Cut order if the schedule slips

F7, then F6, then the extra charts of F5 (keep the policy table and the precision-recall curve). Never cut F1 to F4 or F8.

## 5. Non-goals

Accounts and authentication. Database or persistence beyond process memory. Real-time streaming. Retraining from the UI. Deep learning. Analyst feedback loops. Batch history. Drift monitoring. Dark mode. Internationalisation. Mobile layouts.

## 6. Stack

| Area | Choice |
|---|---|
| ML | Python 3.13, pandas, scikit-learn, LightGBM, joblib. TreeSHAP through LightGBM `pred_contrib`. Training extras: matplotlib, jupyter, shap for cross-checks only. |
| Backend | FastAPI, Pydantic v2, pydantic-settings, uvicorn, python-multipart. In-memory batch store. pytest, httpx, ruff, mypy. |
| Frontend | React, TypeScript (strict), Vite, Tailwind CSS, React Router, TanStack Query, Recharts. API types generated from the contract with `openapi-typescript`, client with `openapi-fetch`. Tests with Vitest, Testing Library and MSW. |
| Quality | Playwright end-to-end, JSON-schema contract checks, GitHub Actions CI. |
| Delivery | Docker multi-stage image, one container, deployed on Render (free tier) from the repository. |

## 7. Timeline

Hours are relative to kickoff. All agents start at H+0 and work in parallel from the contracts.

| Milestone | When | Gate |
|---|---|---|
| M0 Contracts frozen | H+0 | Lead approves `plan/` as is. Version 1.0.0. |
| M1 Stub artifacts and skeletons | H+4 | Stub artifact published. Backend boots on it. Frontend runs against mocks. Docker image builds. |
| M2 Vertical slice | H+10 | Demo batch to queue to summary works end to end locally on the stub. |
| M3 Real model | H+20 | Real artifact published and passes the quality gates in `ml-artifacts.md`. Hard deadline. If the model is late, ship the best passing baseline. |
| M4 Feature freeze | H+26 | F1 to F8 working on the real artifact. Only fixes after this point. |
| M5 Live | H+30 | Public URL up. Smoke test and end-to-end tests pass against it. |
| M6 Release | H+34 | README, talking points and screenshots done. Release gate passed. |

Per-agent task lists with windows are in `agents/<area>/STATUS.md`.

## 8. Human-only steps

Agents cannot do these. The lead does them, ideally at the times shown.

| Step | When | Detail |
|---|---|---|
| Install Node.js LTS | before H+0 | Not currently installed. `winget install OpenJS.NodeJS.LTS`, then reopen the terminal. The frontend agent is blocked without it. |
| Approve the contracts | H+0 | Read `contracts/README.md` and skim the OpenAPI file. |
| Create the GitHub repository and push | by H+4 | Needed for CI and deployment. |
| Create the Render web service | by H+26 | New Web Service from the repository, runtime Docker, free plan. DevOps writes the exact steps in `docs/deployment.md`. |
| Dataset download | none | Scripted from OpenML. Kaggle manual download is only the fallback. |

## 9. Release gate (definition of done)

All must be true. QA verifies and records the result in `agents/qa-docs/HANDOFF.md`.

1. Public URL loads, **Load demo data** works, queue and summary appear.
2. `GET /api/v1/health` reports `model_is_stub: false`.
3. All ML quality gates in `contracts/ml-artifacts.md` pass.
4. Golden examples in `contracts/domain-rules.md` pass on the policy module and on the live summary endpoint.
5. Live API responses conform to `contracts/api.openapi.yaml`.
6. Unit tests, linters and type checks are green in CI for ML, backend and frontend.
7. End-to-end flow passes against the deployed URL: demo, change review cost, open a row, export, model page.
8. Uploading an invalid CSV shows a readable error. Reloading an expired batch shows a clear message.
9. README is a case study with results, trade-offs, limitations and dataset attribution.
10. No commented-out code, no TODO without an owner, no secrets, no unused dependencies.

## 10. What this project demonstrates

Each line is something to say in an interview, and the place that proves it.

| Claim | Evidence |
|---|---|
| Leakage-safe evaluation | Chronological split, deduplication first, test used once. `ml/` tests and `metadata.split`. |
| Right metric for imbalance | Average precision with bootstrap interval. ROC-AUC shown only as reference. Model card page. |
| Calibration matters | Brier score before and after calibration, calibration plot, expected-loss rule depends on it. |
| Business-aware decisions | Cost model and four-policy comparison with a savings versus review cost sweep. |
| Explainability | Per-transaction TreeSHAP reasons in the queue, global importance on the model card. |
| Engineering beyond the notebook | Typed API from a contract, tests, CI, Docker, deployed demo. |
| Honest limitations | Limitations are part of the artifact and shown in the app. |

## 11. Risks

| Risk | Mitigation |
|---|---|
| ML is the critical path | Stub artifact at H+4 lets everyone else proceed. Hard deadline M3. |
| Free tier memory (512 MB) | No `shap` package at runtime, one worker, row and batch caps, memory budget in `config-and-runtime.md`. |
| Free tier cold start | The frontend shows a "server is waking up" state. README states it. |
| Model file does not load in production | Same Python minor, pinned versions, artifact contains no custom pickled classes, QA loads it inside the image. |
| Agents overwrite each other | Strict path ownership in `02-WORKFLOW.md`. |
| Contract drift | QA validates fixtures and live responses against the contract. |
| OpenML copy lacks `Time` | ML agent verifies first and falls back to the Kaggle file. |
| Scope creep | Section 4 is the whole scope. The lead approves additions. |
