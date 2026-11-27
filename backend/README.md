# FraudLens API

The FastAPI application serves `/api/v1` and the API documentation at
`/api/docs`. See the [API contract](../plan/contracts/api.openapi.yaml) for
requests and responses.

After running [setup](../README.md), start the API from the repository root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn fraudlens_api.main:app --port 8000
.\scripts\test.ps1 -Area backend
.\scripts\lint.ps1 -Area backend
```

The committed `ml/artifacts/current` is loaded at startup. Set
`FRAUDLENS_ARTIFACT_DIR` to use another artifact directory. Configuration,
including upload limits and batch expiry, is documented in the
[runtime contract](../plan/contracts/config-and-runtime.md).

Batches are held in memory and disappear on restart or expiry. Run one worker
only. This demo has no authentication and must not be used for real customer
or payment-card data.
