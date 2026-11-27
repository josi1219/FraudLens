# DevOps Agent: Status

Statuses: `todo`, `in_progress`, `blocked`, `done`. Windows are hours after kickoff. Update when a task changes state.

| ID | Task | Depends on | Window | Status |
|---|---|---|---|---|
| OPS-01 | `git init`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.python-version`, `.nvmrc`, `LICENSE`, first commit including `plan/`. Announce in `HANDOFF.md` that others may commit | none | H+0 to H+0.5 | done |
| OPS-02 | PowerShell scripts: setup, dev, test, lint. Smoke script `smoke.py` | OPS-01 | H+1 to H+4 | in_progress |
| OPS-03 | Multi-stage `Dockerfile`, `.dockerignore`, `scripts/docker-run.ps1`. Builds with stub artifacts. **Part of M1** | ML-03, BE-01 | H+3 to H+6 | in_progress (stub image not verified) |
| OPS-04 | GitHub Actions workflows for ml, backend, frontend, Docker build plus smoke | OPS-02, OPS-03 | H+6 to H+10 | blocked (remote jobs did not start) |
| OPS-05 | Verify Docker end to end with the vertical slice, record image size and memory with 10 loaded batches | BE-08, FE-04 | H+10 to H+13 | done (real artifact) |
| OPS-06 | `render.yaml` and `docs/deployment.md` with the human steps, plus fallbacks | OPS-03 | H+13 to H+16 | done |
| OPS-07 | Rebuild with the real artifact, confirm the model loads in the image and memory stays in budget | ML-11 | H+20 to H+22 | done |
| OPS-08 | First production deploy with the lead, run smoke test on the public URL, record cold start and latency. **Milestone M5** | OPS-06, OPS-07 | H+24 to H+30 | todo |
| OPS-09 | Tag `v1.0.0` after QA passes the release gate. Final handoff | QA-13 | H+34 to H+35 | todo |

Notes
- OPS-01 is the first thing that must happen. Everyone else only needs it for committing.
- Image reported 712 MB by `docker image ls`; ten 20,000-row batches used 307.4 MiB per `docker stats` in a one-CPU container. Full 20,000-row explanations exceed the ML performance target.
