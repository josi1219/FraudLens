# DevOps Agent: Handoff

Newest entry first. Add a new entry at the top every time you stop or pause. Write for an agent with no context.

## Entry template

```
### <yyyy-mm-dd hh:mm> | <session label>
- Done:
- In progress (state, files, what is left):
- Next, in order:
- Decisions and why:
- Blockers and questions:
- Contract impact: none | REQ-xxx | CR-xxx
- How to verify (exact commands):
```

---

### 2026-11-27 19:50 | ops OPS-01
- Done: OPS-01. `git init -b main`, baseline commit `81a4566` contains `.gitignore`, `.gitattributes`, `.editorconfig`, `.python-version`, `.nvmrc`, `LICENSE` and all of `plan/`. **All agents may commit now**, only their own paths, explicit paths only.
- In progress: nothing.
- Next, in order: OPS-02 (scripts and `smoke.py`), then OPS-03 once ML-03 and BE-01 exist.
- Decisions and why:
  - `.nvmrc` is `26`. Node 26 (Lithium) is the current LTS on nodejs.org as of 2026-11-27, and `winget install OpenJS.NodeJS.LTS` installs it.
  - `LICENSE` is MIT, holder Yosef Bekalo, year 2026. The plan names no license. The lead may swap it.
  - `.gitignore` ignores the whole `data/` folder, venvs, `node_modules`, `dist`, caches and `.env`. `ml/artifacts/current/` is not ignored.
  - `.gitattributes` forces LF and marks `*.joblib` and images as binary. Files written on Windows may be CRLF in the working tree. Git normalises them on commit, so the warning `CRLF will be replaced by LF` is harmless.
  - The commit message trailer is passed with a second `-m`, for example `git commit -m "ops: summary" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`.
- Blockers and questions: Node.js is not installed on this machine (`node --version` fails). The lead must run `winget install OpenJS.NodeJS.LTS` and reopen the terminal. Docker 29.6.2 is installed and `docker info` answers.
- Contract impact: none.
- How to verify: `git --no-pager log --oneline` shows `ops: add repository baseline and project plan`. `git check-ignore data/raw/creditcard.csv` prints the path. `git check-ignore ml/artifacts/current/model.joblib` prints nothing.

---

### Kickoff | planner
- Done: contracts, plan and this brief are written and validated. `d:\Coding\Port\Project1` is not a git repository yet.
- In progress: nothing started.
- Next, in order: OPS-01 immediately. Then OPS-02 and OPS-03.
- Decisions and why:
  - Single container with one uvicorn worker, because batches are held in process memory.
  - Python 3.13 everywhere. The lead's machine has 3.13, and a pickled model must load under the same minor version in the image.
  - Windows first for local scripts. The lead has git and Docker installed. Node.js is missing and must be installed by the lead.
- Blockers and questions: Docker daemon state was not verified. Check `docker info` early.
- Contract impact: none.
- How to verify: after OPS-01, `git status` works and `git log` shows the baseline commit.
