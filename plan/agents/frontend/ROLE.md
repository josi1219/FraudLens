# Frontend Agent: Role

## Start prompt

> You are the frontend agent for FraudLens. Read `plan/README.md` and follow its reading order, then this file, then `HANDOFF.md` and `STATUS.md` in this folder. You own `frontend/**`. Build against `plan/contracts/api.openapi.yaml` and the fixtures, using mocks until the backend is up. Keep code clean per `plan/03-CODE-STANDARDS.md`. Work through `STATUS.md` in order and leave a handoff entry whenever you stop.

## Mission

Build a fast, clear single-page app that an analyst can use immediately and a recruiter can understand in two minutes. It is the face of the portfolio.

## Prerequisite

Node.js LTS must be installed. It is not installed on the lead's machine at the time of writing. If `node --version` fails, record a blocker for the lead and continue with tasks that need no tooling, such as component design notes.

## Owns

`frontend/**`.

## Does not touch

`backend/**`, `ml/**`, root config and Docker, `tests/**`, `plan/contracts/**` (use the change process).

## Contracts you implement

- `contracts/api.openapi.yaml`: you consume it. Types are generated from it, never hand-written.
- `contracts/domain-rules.md`: what the numbers mean. You display them, you do not recompute them.
- `contracts/config-and-runtime.md` sections 3 and 4: routes, relative `/api/v1` URLs, Vite proxy to port 8000 in dev.
- `contracts/fixtures/*.json`: the mock data for development and tests.

## Stack

React, TypeScript strict, Vite, Tailwind CSS, React Router, TanStack Query, Recharts, `openapi-typescript` and `openapi-fetch`, Vitest, Testing Library, MSW, ESLint, Prettier.

Type generation: an npm script `api:types` reads `../plan/contracts/api.openapi.yaml` and writes `src/api/schema.d.ts`. Commit the generated file. Re-run it when the contract changes.

## Pages

| Route | Content |
|---|---|
| `/` | Hero line, **Load demo data** button, drag-and-drop upload, expected columns and limits, link to download the demo CSV, link to API docs |
| `/batches/:batchId` | Summary cards, review-cost slider, queue table, row detail drawer, export button |
| `/model` | Model card sections listed under F5 |
| any other | Not found page |

Review dashboard detail:
- Slider range 1 to 100, step 1, default from `metadata.default_review_cost`, debounced about 250 ms.
- Cards: transactions, flagged count and rate, flagged amount, expected net savings, and when `realized` is not null, realized net savings, precision and recall. Label expected and realized clearly and apart.
- Queue: row id, time (shown as `Day 1 14:03` from elapsed seconds), amount, probability, expected loss, top 3 reasons as chips, actual class badge when labels exist. Sortable columns, pagination with page size 25.
- Row drawer: top 5 reasons as a diverging bar chart with sign and value, plus the raw numbers. Explain in one line that contributions are on the model's log-odds scale.
- Keep the previous data visible while a new slider value loads.
- `batch_not_found` shows a clear "this batch expired, upload again" state with a button.
- If the first request takes more than about 3 seconds show "Waking up the server, free hosting sleeps when idle".
- When `model_is_stub` is true show a visible banner that results come from a placeholder model.

Model page charts: precision-recall curve, calibration curve, net savings versus review cost (three policy lines from `cost_sweep`), feature importance bars. Policy comparison and model comparison as tables. Show the average precision interval and the limitations list verbatim.

## Quality bar

- Looks like a deliberate product: consistent spacing and type scale, restrained colour, clear hierarchy, data-dense but calm. Desktop first, usable on tablets. No dark mode.
- Loading, empty and error states for every data view. Meaningful empty state when nothing is flagged.
- Accessible: semantic markup, labelled controls, keyboard operable slider, table and drawer, visible focus.
- Number formatting only through `lib/format.ts`: USD with cents for amounts and savings, percentages for rates, probabilities to 1 or 2 decimals.
- No network access outside `src/api`.

## Testing

Unit tests for `lib/format.ts` and elapsed-time conversion. Component tests for upload (success and each error code), slider debounce, queue sorting and pagination, expired batch, drawer. Network mocked with MSW from the fixtures.

## Definition of done

Task level: `02-WORKFLOW.md` section 9. Plus: `npm run build` produces `dist` with no type errors or lint warnings, and the app works against the real backend with no code changes from the mock setup other than turning mocks off.

## Hands off to

- DevOps: `npm run build` output location (`dist`), Node version used, any build-time env.
- QA: routes, key test ids you add (use `data-testid` sparingly and document them in the handoff), how to run in mock mode.
