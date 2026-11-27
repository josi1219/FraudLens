# ML Agent: Handoff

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

### Kickoff | planner
- Done: contracts, plan and this brief are written and validated. The OpenAPI spec is valid, fixtures match their schemas.
- In progress: nothing started in `ml/`.
- Next, in order: ML-01 to ML-03 first. Backend and frontend wait for the stub artifact (M1, H+4).
- Decisions and why:
  - LightGBM `pred_contrib` for explanations, no `shap` at runtime, to fit a 512 MB host.
  - Expected-loss flagging rule needs calibrated probabilities, so calibration is mandatory.
  - Python 3.13 matches the lead's machine. The runtime image must match.
- Blockers and questions: the lead needs to install Node.js (frontend only). Not an ML blocker.
- Contract impact: none.
- How to verify: `python -m fraudlens_ml.stub` once ML-03 is done.
