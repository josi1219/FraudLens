# Contracts

Version: **1.0.0**. Frozen at M0. These files are the only agreement between areas.

| File | Defines | Producer | Consumers |
|---|---|---|---|
| `api.openapi.yaml` | HTTP API, request and response shapes, error codes, and the shapes of `metadata.json` and `metrics.json` | backend, ml (model card schemas) | frontend, qa |
| `domain-rules.md` | CSV input schema, validation errors, cost model, flagging rule, ranking, export format, golden examples | lead | everyone |
| `ml-artifacts.md` | Artifact files, Python inference and policy interfaces, stub rules, ML quality gates | ml | backend, qa, ops |
| `config-and-runtime.md` | Toolchain, container layout, URLs, environment variables, startup behaviour | backend, ops | everyone |
| `fixtures/*.json` | Example payloads valid against the OpenAPI schemas | backend, ml | frontend (mocks), backend and qa (tests) |
| `CHANGELOG.md` | History of contract versions | whoever changes a contract | everyone |
| `CHANGE-REQUESTS.md` | Proposed breaking changes awaiting the lead | any agent | lead |

## Rules

1. Contracts are code. Read them before building. If something is unclear, file a request instead of guessing.
2. Implementations conform to the contract. The contract does not bend to the implementation.
3. Change process is in `../02-WORKFLOW.md` section 4.
4. Fixtures are valid against the schemas and numerically consistent. Anyone editing a schema updates the affected fixtures in the same change.
5. `qa` validates fixtures against the OpenAPI schemas and live responses against the contract in CI.

## Precedence when documents disagree

`api.openapi.yaml` for wire shapes, then `domain-rules.md` for meanings and math, then `ml-artifacts.md`, then `config-and-runtime.md`. Report any disagreement as a request so it gets fixed at the source.
