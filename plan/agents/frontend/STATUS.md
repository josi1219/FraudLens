# Frontend Agent: Status

Statuses: `todo`, `in_progress`, `blocked`, `done`. Windows are hours after kickoff. Update when a task changes state.

| ID | Task | Depends on | Window | Status |
|---|---|---|---|---|
| FE-01 | Scaffold Vite, React, strict TypeScript, Tailwind, ESLint, Prettier, Vitest, router, layout shell, `api:types` script and generated types | Node installed | H+0 to H+2 | todo |
| FE-02 | API client in `src/api`, query hooks, MSW handlers from `contracts/fixtures`, mock mode switch | FE-01 | H+2 to H+4 | todo |
| FE-03 | Upload page: demo button, dropzone, validation error display, limits info, sample CSV link | FE-02 | H+3 to H+7 | todo |
| FE-04 | Review dashboard: summary cards and review-cost slider with debounce. **Milestone M2** with the backend | FE-02 | H+6 to H+10 | todo |
| FE-05 | Queue table: sort, pagination, reason chips, empty state, row detail drawer with reasons chart | FE-04 | H+8 to H+13 | todo |
| FE-06 | Export button, expired batch state, server waking state, stub-model banner | FE-05 | H+12 to H+15 | todo |
| FE-07 | Model card page with tables and Recharts charts, using `fixtures/model-card.json` first | FE-02 | H+10 to H+18 | todo |
| FE-08 | Unit and component tests for the flows listed in `ROLE.md` | FE-06 | H+14 to H+20 | todo |
| FE-09 | Connect to the real backend, remove friction found in integration, check against the real artifact | M2, ML-11 | H+20 to H+26 | todo |
| FE-10 | Polish: responsive pass, accessibility pass, spacing and type consistency, page titles, favicon | FE-09 | H+24 to H+29 | todo |
| FE-11 | `frontend/README.md` and final handoff | FE-10 | H+29 to H+31 | todo |

Notes
- If Node is missing at H+0, set FE-01 to `blocked` and tell the lead immediately.
