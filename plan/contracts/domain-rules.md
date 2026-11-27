# Domain Rules

Contract version: 1.0.0. These rules define what the numbers in the product mean. Backend, frontend, ML and QA all implement or display exactly this, nothing else.

## 1. Input schema

Dataset: Credit Card Fraud Detection, Worldline and ULB Machine Learning Group (2013, European cardholders, two days of transactions).

| Column | Type | Rule |
|---|---|---|
| `Time` | number | Required. Seconds since the first transaction of the dataset. Finite, `>= 0`. |
| `V1` … `V28` | number | Required. PCA components, anonymised. Finite. |
| `Amount` | number | Required. USD. Finite, `>= 0`. |
| `Class` | integer | Optional. `0` legitimate, `1` fraud. Quoted values such as `"1"` are accepted. When present it must be valid for every row. |

CSV rules:

- UTF-8, comma delimited, first line is the header, column names are case sensitive.
- Extra columns are ignored.
- Column order does not matter.
- Limits: at most 10 MB and at most 20 000 data rows. At least 1 data row.
- `row_id` is the 1-based index of the data row in the uploaded file and never changes.

Error mapping (see `ErrorResponse` in `api.openapi.yaml`):

| Situation | HTTP | `error.code` |
|---|---|---|
| Not parseable as CSV or not UTF-8 | 400 | `invalid_file` |
| Header only, or no content | 400 | `empty_file` |
| One or more required columns absent | 400 | `missing_columns` |
| Non-numeric, non-finite, negative `Amount` or `Time`, invalid `Class` | 400 | `invalid_values` |
| File larger than 10 MB | 413 | `file_too_large` |
| More than 20 000 data rows | 413 | `too_many_rows` |
| Unknown or expired batch | 404 | `batch_not_found` |
| Invalid query parameter or JSON body | 422 | `validation_error` |

`details` lists at most 20 problems. Each has `message` and, when known, `row` and `column`. `missing_columns` lists every absent column name in `details[].column`.

## 2. Units and rounding

- Money is USD. Money values in API responses are rounded half-up to 2 decimals after all arithmetic is done on unrounded values.
- Probabilities in API responses are rounded to 6 decimals.
- Unrounded values are used for flagging, ranking and sums. Rounding is presentation only.

## 3. Cost model

One parameter: `review_cost` (USD to manually review one transaction). Default 5. Allowed range 0.5 to 500.

Per transaction `i`: `amount_i`, calibrated fraud probability `p_i`, optional label `y_i`.

```
expected_loss_i = p_i * amount_i
flagged_i       = expected_loss_i >= review_cost
```

`>=` is intentional: a transaction whose expected loss equals the review cost is flagged.

Reference policy, "flag nothing": no review cost is paid and every fraud is paid out in full.

Expected costs (always available):

```
baseline_loss = sum_i(p_i * amount_i)
policy_loss   = review_cost * count(flagged) + sum_{i not flagged}(p_i * amount_i)
net_savings   = baseline_loss - policy_loss
```

Realized costs (only when labels exist, `y_i` in {0, 1}):

```
fraud_count        = count(y_i = 1)
caught_fraud_count = count(y_i = 1 and flagged_i)
missed_fraud_count = fraud_count - caught_fraud_count
baseline_loss      = sum_{y_i = 1}(amount_i)
policy_loss        = review_cost * count(flagged) + sum_{y_i = 1 and not flagged_i}(amount_i)
net_savings        = baseline_loss - policy_loss
precision          = caught_fraud_count / count(flagged)       null when nothing is flagged
recall             = caught_fraud_count / fraud_count          null when fraud_count = 0
```

`net_savings` of the expected-loss rule is never negative on expected costs, because every flagged transaction has `expected_loss >= review_cost`. Realized savings can be negative.

## 4. Ranking

The review queue contains flagged transactions only. Default order is `expected_loss` descending. Ties are broken by `row_id` ascending, for every `sort_by` value, so pagination is deterministic.

## 5. Explanations

`top_reasons` has up to 5 entries sorted by `abs(contribution)` descending. `contribution` is the TreeSHAP value of the base gradient-boosted model on the log-odds scale (LightGBM `pred_contrib`). Calibration is monotonic, so the sign and ranking stay valid for the calibrated probability, but the magnitude is on the uncalibrated log-odds scale. The UI must not present contributions as percentage points.

## 6. Export columns

`GET /api/v1/batches/{id}/export` returns flagged rows only, `expected_loss` descending, header included:

```
row_id,time,amount,fraud_probability,expected_loss,reason_1,reason_2,reason_3,actual_class
```

- `reason_n` is formatted `V14 (+3.41)` with a signed value and 2 decimals, empty when absent.
- `actual_class` is empty when the upload had no labels.
- Numbers use `.` as decimal separator. Money has 2 decimals, probability 6 decimals.

## 7. Golden examples

Both examples use these four transactions. They are the reference unit tests for `fraudlens_ml.policy` and for the summary endpoint.

| row_id | amount | p | y | expected_loss |
|---|---|---|---|---|
| 1 | 100.00 | 0.30 | 1 | 30.00 |
| 2 | 20.00 | 0.10 | 0 | 2.00 |
| 3 | 400.00 | 0.02 | 0 | 8.00 |
| 4 | 10.00 | 0.60 | 1 | 6.00 |

`review_cost = 5`: flagged rows 1, 3, 4.

| | baseline_loss | policy_loss | net_savings |
|---|---|---|---|
| expected | 46.00 | 17.00 | 29.00 |
| realized | 110.00 | 15.00 | 95.00 |

Realized details: `fraud_count 2`, `caught 2`, `missed 0`, `precision 0.666667`, `recall 1.0`.

`review_cost = 10`: flagged row 1 only.

| | baseline_loss | policy_loss | net_savings |
|---|---|---|---|
| expected | 46.00 | 26.00 | 20.00 |
| realized | 110.00 | 20.00 | 90.00 |

Realized details: `fraud_count 2`, `caught 1`, `missed 1`, `precision 1.0`, `recall 0.5`.
