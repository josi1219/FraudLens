# Cross-Area Requests

Append-only. Add a row at the bottom. The addressee updates `status` and `resolution` of its own rows only.

Statuses: `open`, `done`, `declined`. Ids are sequential: `REQ-001`, `REQ-002`.

| id | date | from | to | request | status | resolution |
|---|---|---|---|---|---|---|
| REQ-001 | 2026-11-28 | planner | frontend | Model comparison says "Selected on validation average precision", but LightGBM was the predetermined model family; clarify the copy. Also disclose that test label counts influenced split boundary selection, so the test window is not fully independent. | open | |
