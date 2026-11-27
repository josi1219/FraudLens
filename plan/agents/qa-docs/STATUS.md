# QA and Docs Agent: Status

Statuses: `todo`, `in_progress`, `blocked`, `done`. Windows are hours after kickoff. Update when a task changes state.

| ID | Task | Depends on | Window | Status |
|---|---|---|---|---|
| QA-01 | Test harness in `tests/`: layout, pytest config, contract test that validates the OpenAPI file and every fixture against its schema | none | H+0 to H+3 | todo |
| QA-02 | Golden tests from `domain-rules.md` section 7 for `fraudlens_ml.policy` | ML-02 | H+3 to H+5 | todo |
| QA-03 | **M1 check**: stub generates, backend boots, frontend renders on mocks, image builds. Report in `HANDOFF.md` | ML-03, BE-01, FE-02, OPS-03 | H+4 to H+5 | todo |
| QA-04 | Live API conformance tests and the golden examples against the summary endpoint | BE-08 | H+9 to H+12 | todo |
| QA-05 | **M2 check**: demo to summary to queue to export on the stub, local and in Docker | BE-09, FE-06, OPS-05 | H+12 to H+14 | todo |
| QA-06 | Playwright end-to-end suite for the flows in `ROLE.md` | FE-06 | H+13 to H+19 | todo |
| QA-07 | Artifact checks and parity test. **M3 check** against the quality gates | ML-11 | H+20 to H+22 | todo |
| QA-08 | Limits and performance checks: oversized upload, too many rows, 20 000-row scoring, memory in the container | BE-12, OPS-07 | H+20 to H+24 | todo |
| QA-09 | **M4 check**: acceptance criteria of F1 to F8 on the real artifact | FE-09, BE-13 | H+26 to H+28 | todo |
| QA-10 | Run end-to-end suite and smoke test on the public URL. **M5 check** | OPS-08 | H+30 to H+31 | todo |
| QA-11 | Root `README.md` case study and `docs/talking-points.md`, numbers from `metrics.json` | ML-12 | H+24 to H+32 | todo |
| QA-12 | Screenshots in `docs/assets/` from the deployed app | OPS-08 | H+30 to H+32 | todo |
| QA-13 | Release gate review with evidence per line, final report. **M6** | QA-10, QA-11, QA-12 | H+32 to H+34 | todo |

Notes
- Draft README structure and talking-point outlines early, fill in numbers once ML-11 lands.
