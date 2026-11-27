# FraudLens Plan: Start Here

Every agent reads this file first.

## What we are building

A web app where a fraud analyst uploads card transactions and gets a cost-optimised review queue with a reason for every flag. Full vision, users, features and timeline: `00-PROJECT-PLAN.md`.

## Reading order

| Order | File | Why |
|---|---|---|
| 1 | `00-PROJECT-PLAN.md` | Scope, features, milestones, release gate |
| 2 | `01-ARCHITECTURE.md` | How the parts fit, repo layout, design decisions |
| 3 | `02-WORKFLOW.md` | Path ownership, handoffs, contract changes, git rules |
| 4 | `03-CODE-STANDARDS.md` | Clean code rules. Binding for every agent |
| 5 | `contracts/` | The agreements between areas. Start with `contracts/README.md` |
| 6 | `agents/<your-area>/ROLE.md` | Your scope, tasks and start prompt |
| 7 | `agents/<your-area>/HANDOFF.md` and `STATUS.md` | Where the previous session stopped |

## Folder map

```
plan/
├── README.md                 you are here
├── 00-PROJECT-PLAN.md
├── 01-ARCHITECTURE.md
├── 02-WORKFLOW.md
├── 03-CODE-STANDARDS.md
├── contracts/
│   ├── README.md
│   ├── api.openapi.yaml
│   ├── domain-rules.md
│   ├── ml-artifacts.md
│   ├── config-and-runtime.md
│   ├── fixtures/
│   ├── CHANGELOG.md
│   └── CHANGE-REQUESTS.md
└── agents/
    ├── REQUESTS.md           cross-area requests, append-only
    ├── ml/                   ROLE.md  STATUS.md  HANDOFF.md
    ├── backend/              ROLE.md  STATUS.md  HANDOFF.md
    ├── frontend/             ROLE.md  STATUS.md  HANDOFF.md
    ├── devops/               ROLE.md  STATUS.md  HANDOFF.md
    └── qa-docs/              ROLE.md  STATUS.md  HANDOFF.md
```

## Non-negotiables

1. Edit only the paths your area owns (`02-WORKFLOW.md` section 2).
2. Code against the contracts, not against another area's source.
3. Keep code clean: no decorative or narrating comments, no dead code (`03-CODE-STANDARDS.md`).
4. Leave a `HANDOFF.md` entry whenever you stop, written for someone with no context.
5. Scope is fixed. Anything outside `00-PROJECT-PLAN.md` section 4 goes to the lead.
