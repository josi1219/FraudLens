# Workflow for Parallel Agents

Five agents and one human lead work at the same time in one working tree. These rules keep them from colliding.

## 1. Roles

| Role | Short | Folder | Responsibility |
|---|---|---|---|
| Lead (human) | lead | | Approves contracts and scope, does the human-only steps, resolves blocked requests. |
| ML | `ml` | `plan/agents/ml/` | Data, model, calibration, evaluation, policy math, inference package, artifacts. |
| Backend | `be` | `plan/agents/backend/` | API, validation, batch store, scoring service, static serving. |
| Frontend | `fe` | `plan/agents/frontend/` | The web application. |
| DevOps | `ops` | `plan/agents/devops/` | Repo setup, scripts, Docker, CI, deployment. |
| QA and Docs | `qa` | `plan/agents/qa-docs/` | Tests that cross areas, contract checks, README, talking points, release gate. |

## 2. Path ownership

An agent edits only the paths it owns. Everything else is read-only for it.

| Path | Owner |
|---|---|
| `ml/**` | ml |
| `backend/**` | be |
| `frontend/**` | fe |
| `Dockerfile`, `.dockerignore`, `render.yaml`, `.github/**`, `scripts/**`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.python-version`, `.nvmrc`, `LICENSE`, `docs/deployment.md` | ops |
| `tests/**`, `README.md`, `docs/**` except `docs/deployment.md` | qa |
| `plan/agents/<area>/**` | that area's agent |
| `plan/agents/REQUESTS.md` | append-only for everyone |
| `plan/contracts/**` | lead, plus the producer for additive changes (section 4) |
| `plan/00-*.md`, `plan/01-*.md`, `plan/02-*.md`, `plan/03-*.md`, `plan/README.md` | lead |
| `data/**` | ml (local, gitignored) |

Per-area tests live inside the area (`ml/tests`, `backend/tests`, `frontend/src/**/*.test.tsx`) and belong to that area. `tests/` at the root is for cross-area tests only.

If you need a change in someone else's area, do not edit it. Write a request (section 5).

## 3. Information flow between areas

| From | To | Through |
|---|---|---|
| ml | be | `ml-artifacts.md`: `fraudlens_ml.inference`, `fraudlens_ml.policy`, artifacts |
| be | fe | `api.openapi.yaml` and `fixtures/` |
| ml | fe | `GET /api/v1/model`, shaped by `ModelMetadata` and `ModelMetrics` |
| all | ops | `config-and-runtime.md` |
| all | qa | contracts, `domain-rules.md` golden examples, `STATUS.md` files |

Nobody reads another area's source to learn how to integrate. If the contract is not enough, the contract is wrong. File a change request.

## 4. Contract changes

Contracts live in `plan/contracts/`. Version 1.0.0 is frozen at M0.

**Additive and backwards compatible** (new optional field, new endpoint, new enum value that clients can ignore, clearer wording):
1. The producing agent edits the contract file.
2. It adds an entry to `contracts/CHANGELOG.md` and bumps the minor version.
3. It adds a row to `agents/REQUESTS.md` addressed to every consuming area saying what changed.
4. Consumers adopt it when convenient.

**Breaking** (removed or renamed field, type change, tighter validation, changed meaning):
1. The agent adds an entry to `contracts/CHANGE-REQUESTS.md` with status `proposed`.
2. The lead approves or rejects. Only then is the contract edited and the major version bumped.
3. No agent writes code that depends on a proposed change.

When in doubt, treat it as breaking.

## 5. Cross-area requests

`plan/agents/REQUESTS.md` is an append-only table: id, date, from, to, request, status, resolution. The addressee reads it at the start of every session, handles `open` rows, and sets them to `done` or `declined` with a one-line resolution. If a request blocks you, also write it under Blockers in your `HANDOFF.md`.

## 6. Session protocol

At the start of every session, in this order:

1. `plan/README.md`, then your `ROLE.md`.
2. The newest entry in your `HANDOFF.md`, then your `STATUS.md`.
3. `contracts/CHANGELOG.md` for anything new, then `agents/REQUESTS.md` for rows addressed to you.

While working:

- Set a task to `in_progress` in `STATUS.md` before starting and to `done` when it meets the definition of done below.
- Commit small and often, only paths you own.

At the end of a session, or whenever you pause for more than a few minutes, add a new entry at the top of your `HANDOFF.md` using the template in that file. Write it for an agent who has none of your context.

## 7. Git rules

- One branch, `main`. Ownership makes branches unnecessary.
- DevOps runs `git init` and the first commit (task OPS-01). Until then, write files and wait to commit.
- Stage explicit paths. Never `git add -A` or `git add .`.
- Commit messages: `<scope>: <imperative summary>` with scope `ml`, `api`, `web`, `ops`, `qa`, `docs` or `plan`. Example: `api: validate uploaded CSV columns`.
- Commits end with the trailer `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.
- If git reports an index lock held by another agent, wait a few seconds and retry. Do not delete lock files.
- Never rewrite history, never force push.

## 8. Integration checkpoints

| Checkpoint | Who runs it | Pass condition |
|---|---|---|
| M1 | qa | `python -m fraudlens_ml.stub` works. Backend boots and `GET /api/v1/health` answers. Frontend dev server renders against mocks. `docker build` succeeds. |
| M2 | qa | Demo batch to summary to queue to export works against the stub, locally and in Docker. |
| M3 | qa | Real artifact passes every gate in `ml-artifacts.md` section 8 and loads inside the image. |
| M4 | qa | Every acceptance criterion of F1 to F8 passes against the real artifact. |
| M5 | ops, qa | Smoke test and end-to-end tests pass on the public URL. |
| M6 | qa | Release gate in `00-PROJECT-PLAN.md` section 9. |

## 9. Definition of done for a task

- Behaviour matches the contract and the acceptance criteria.
- Tests for new behaviour exist and pass. Linters and type checks pass with no new warnings.
- Code follows `03-CODE-STANDARDS.md`: no dead code, no stray comments, no unused dependencies.
- New dependencies, commands and decisions are recorded in your `HANDOFF.md`.
- `STATUS.md` is updated.

## 10. When blocked

1. Look for a way to continue with the contract, fixtures or the stub.
2. If another area must act, add a request and move to the next task.
3. If a decision is needed from the human, record it under Blockers in `HANDOFF.md` with the options and your recommendation, then continue with the recommendation unless it is irreversible.
