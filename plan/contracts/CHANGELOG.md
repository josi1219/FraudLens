# Contract Changelog

Newest first. Format: version, date, author area, summary, affected areas.

## 1.0.1

- API: added error code `not_found` to `ErrorResponse.error.code`. It is returned with HTTP 404 for any unknown `/api/*` path (and any other unmatched route), so the envelope stays JSON. `batch_not_found` is unchanged and still means an unknown or expired batch.
- ML: `fraudlens_ml.rounding` (`round_money`, `round_probability`) is the single half-up rounding helper. The backend imports it instead of re-implementing it.
- ML: `FraudModel.predict(..., top_k=0)` skips the contribution computation and returns empty reason lists.
- Backend: `Reason.value` and `Reason.contribution` are rounded to 6 decimals in API responses.
- Affected: frontend (regenerate API types: new error code), backend, ml.

## 1.0.0

- Initial contract set: API, domain rules, ML artifacts, runtime, fixtures.
- Affected: all areas.
