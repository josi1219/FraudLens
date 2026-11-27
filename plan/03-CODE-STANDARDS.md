# Code Standards

Applies to every agent and every file. The goal: a reviewer can read any file top to bottom and understand it without comments.

## 1. Principles

1. **Clarity over cleverness.** Plain code a junior can follow.
2. **Names carry the meaning.** If a comment is needed to explain what a line does, rename or extract instead.
3. **Small units.** Functions do one thing and fit on a screen (about 40 lines). Files stay under about 300 lines. Split by responsibility, not by line count.
4. **No dead weight.** No unused code, imports, variables, files, dependencies or config. Delete, do not comment out.
5. **Consistency.** Follow the existing pattern in the repo before inventing a new one.
6. **Smallest dependency set.** Add a dependency only when it removes real complexity, and record it in your `HANDOFF.md`.

## 2. Comments

Comments are rare. They explain **why**, never **what**.

Allowed:
- A non-obvious constraint or trade-off: `# >= so a transaction at exactly the review cost is flagged (domain-rules.md section 3).`
- A workaround with its reason.
- A public API docstring of one line when the name and type hints are not enough.

Forbidden:
- Comments that restate the code (`# loop over rows`, `// set state`).
- Commented-out code.
- Section banners, separators, ASCII art (`# ---- helpers ----`).
- Change history, author notes, dates, "added for X" notes.
- `TODO` or `FIXME` without an owner and a request id (`# TODO(be, REQ-014): ...`). Prefer fixing it or filing a request.
- Emoji anywhere in code, comments, logs and commit messages.
- Multi-paragraph docstrings and narrated walkthroughs.

Test names describe behaviour, so tests need almost no comments.

## 3. Python (`ml`, `backend`, `tests`)

- Python 3.13. Type hints on every function signature. `mypy --strict` passes for `fraudlens_ml` and `fraudlens_api`.
- `ruff check` and `ruff format` clean. Shared config is in each package's `pyproject.toml`, line length 100.
- `snake_case` for functions, variables and modules. `PascalCase` for classes. `UPPER_SNAKE` for constants.
- Use `pathlib`, never string paths. Use `logging`, never `print`, in library and service code. CLI entry points may print results.
- Data shapes are dataclasses or Pydantic models, not loose dicts passed around.
- No mutable global state. Dependencies are passed in or created once at startup.
- Configuration comes from `pydantic-settings` in the backend and from explicit arguments in `ml`. No `os.environ` outside `fraudlens_api.settings`.
- Raise specific exceptions with actionable messages. Do not swallow exceptions. Do not use bare `except`.
- Randomness takes an explicit seed. Anything that trains or splits is deterministic.
- Notebooks hold exploration only. Every function the pipeline uses lives in the package and is tested. Notebooks are committed with outputs cleared, except the final EDA notebook which keeps outputs.
- Backend layering: routes parse and respond, services hold logic, nothing in a route does more than call a service and shape the response.
- Test with `pytest`. Arrange, act, assert. One behaviour per test. No network, no sleeps, no reliance on test order. Use fixtures from `plan/contracts/fixtures` where relevant.

## 4. TypeScript and React (`frontend`)

- `strict` TypeScript. No `any`, no non-null assertion `!` without a reason, no `@ts-ignore`.
- ESLint and Prettier clean. Prettier defaults plus single quotes.
- Files: components `PascalCase.tsx`, everything else `camelCase.ts`. One exported component per file, named export, no default exports.
- Feature folders: `features/upload`, `features/review`, `features/model`. Shared pieces in `components/` and `lib/`.
- Only `src/api` talks to the network. Components use hooks that wrap TanStack Query. API types come from the generated file, never hand-copied.
- Components stay small and presentational where possible. Logic lives in hooks and `lib/` functions that are unit tested.
- Styling with Tailwind utility classes only. No inline style objects except for dynamic chart sizes. No CSS-in-JS.
- Every data view has loading, empty and error states.
- Accessibility basics: semantic elements, labelled form controls, keyboard operable controls, sufficient contrast, visible focus.
- Formatting helpers (money, percent, elapsed time) live in `lib/format.ts` and are the only place numbers are formatted for display.
- Tests with Vitest and Testing Library, network mocked with MSW using `plan/contracts/fixtures`.

## 5. Docker, CI and scripts (`ops`)

- Pin base image tags and tool versions. Leave no `latest`.
- Scripts are PowerShell for local use, small, single-purpose, with `Set-StrictMode` and fail-fast behaviour. CI steps call the same commands.
- No secrets in the repo. Nothing needs one for this project.

## 6. Documentation (`qa`, and area READMEs)

- Plain, direct sentences. State what and why, then how. No marketing language, no emoji.
- Commands are copy-pasteable and tested on Windows PowerShell.
- Numbers in documentation come from `metrics.json` or measured runs. Never invent or round up results.
- Each area README (`ml`, `backend`, `frontend`) covers: purpose, setup, run, test, structure, key decisions. One screen.

## 7. Review checklist

Before marking any task done, check your own diff:

- [ ] Names explain themselves. No comment restates code.
- [ ] No leftover debug output, commented-out code or unused imports.
- [ ] Types complete. Linter, formatter and type checker pass.
- [ ] Tests cover the new behaviour and edge cases.
- [ ] Error paths return the contract error shape or a clear exception.
- [ ] Nothing outside my owned paths changed.
- [ ] `STATUS.md` and `HANDOFF.md` updated.
