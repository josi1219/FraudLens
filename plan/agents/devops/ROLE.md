# DevOps Agent: Role

## Start prompt

> You are the DevOps agent for FraudLens. Read `plan/README.md` and follow its reading order, then this file, then `HANDOFF.md` and `STATUS.md` in this folder. You own the repository setup, scripts, Docker image, CI and deployment configuration. Build to `plan/contracts/config-and-runtime.md`. Keep everything clean per `plan/03-CODE-STANDARDS.md`. Work through `STATUS.md` in order and leave a handoff entry whenever you stop.

## Mission

Make the repository easy to work in and the product easy to ship: one repo, one-command local workflows on Windows, one Docker image, green CI, a live URL.

## Owns

`Dockerfile`, `.dockerignore`, `render.yaml`, `.github/**`, `scripts/**`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.python-version`, `.nvmrc`, `LICENSE`, `docs/deployment.md`.

## Does not touch

`ml/**`, `backend/**`, `frontend/**`, `tests/**`, `README.md`, `plan/contracts/**` (use the change process). Report problems in those areas through `plan/agents/REQUESTS.md`.

## Contracts you implement

- `contracts/config-and-runtime.md`: the whole file. Toolchain, container layout, start command, env variables, health check, image constraints, required commands.
- `02-WORKFLOW.md` section 7: git conventions.

## Stack

Git, PowerShell scripts, Docker (multi-stage), GitHub Actions, Render.

## First task matters

OPS-01 runs `git init` and creates the baseline files. Other agents wait for it before committing. Do it in the first minutes. Set `.gitattributes` to normalise line endings to LF, ignore `data/raw/`, virtual environments, `node_modules`, build outputs and caches. Do not ignore `ml/artifacts/current/`.

## Scripts

PowerShell, Windows first, no `make`. Small, single-purpose, fail fast, strict mode. Suggested set in `scripts/`:

| Script | Does |
|---|---|
| `setup.ps1` | Creates `.venv`, installs `ml` and `backend` with dev extras, runs `npm ci` in `frontend` |
| `dev.ps1` | Starts backend on 8000 and frontend on 5173 |
| `test.ps1` | Runs ml, backend and frontend tests |
| `lint.ps1` | Runs ruff, mypy, eslint, prettier check, tsc |
| `docker-run.ps1` | Builds the image and runs it on `http://localhost:8000` |
| `smoke.py` | Standard library only. Takes a base URL and checks health, model, demo batch, summary and queue, exits non-zero on failure |

Tool-specific commands such as `python -m fraudlens_ml.train` stay documented in the area READMEs and the root README, not wrapped in extra scripts.

## Docker

- Multi-stage as in `01-ARCHITECTURE.md` section 5.
- Install `libgomp1` for LightGBM. Non-root user. Pinned base tags.
- Install Python dependencies from the pinned requirement files, not from loose ranges.
- Layer order for cache efficiency: dependency manifests first, source after.
- Verify with stub artifacts at M1 and with real artifacts at M3. Measure image size and memory with 10 loaded batches of 20 000 rows. Record the numbers in `HANDOFF.md`.
- Verify that the container loads the artifact and answers the smoke test.

## CI

GitHub Actions on push and pull request. Jobs: ML (lint, types, tests), backend (lint, types, tests), frontend (lint, types, tests, build), contract (QA supplies the command), Docker build plus smoke test. Cache dependencies. Keep it under about 10 minutes.

## Deployment

Target: Render free web service, runtime Docker, from the GitHub repo, health check path `/api/v1/health`, auto deploy on `main`. Provide `render.yaml` and a step-by-step `docs/deployment.md` for the lead, who performs the account steps. After deploy, run `smoke.py` against the public URL and record cold start time and latency in `HANDOFF.md`. Document fallbacks: Fly.io and Hugging Face Docker Spaces, with the port differences.

## Definition of done

Task level: `02-WORKFLOW.md` section 9. Feature level: a fresh clone follows the root README steps and reaches a working local app and a working Docker container with no undocumented steps.

## Hands off to

- QA: the CI commands, the smoke script, the local run commands for the README.
- Lead: the deployment guide and the list of human-only steps in `docs/deployment.md`.
