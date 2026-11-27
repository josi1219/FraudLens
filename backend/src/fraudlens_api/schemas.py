from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field

REVIEW_COST_MIN = 0.5
REVIEW_COST_MAX = 500.0
DEFAULT_REVIEW_COST = 5.0
MAX_SCORE_TRANSACTIONS = 1000

ErrorCode = Literal[
    "invalid_file",
    "empty_file",
    "missing_columns",
    "invalid_values",
    "file_too_large",
    "too_many_rows",
    "batch_not_found",
    "not_found",
    "validation_error",
    "internal_error",
]

Finite = Annotated[float, Field(allow_inf_nan=False)]
ReviewCost = Annotated[float, Field(ge=REVIEW_COST_MIN, le=REVIEW_COST_MAX)]


class ErrorDetail(BaseModel):
    message: str
    row: int | None = None
    column: str | None = None


class ErrorBody(BaseModel):
    code: ErrorCode
    message: str
    details: list[ErrorDetail] | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody


class Health(BaseModel):
    status: Literal["ok"] = "ok"
    model_version: str
    model_is_stub: bool


class ModelCard(BaseModel):
    metadata: dict[str, Any]
    metrics: dict[str, Any]


class Reason(BaseModel):
    feature: str
    value: float
    contribution: float


class BatchCreated(BaseModel):
    batch_id: str
    filename: str
    row_count: int
    has_labels: bool
    model_version: str
    created_at: str
    expires_at: str


class ExpectedCostsOut(BaseModel):
    baseline_loss: float
    policy_loss: float
    net_savings: float


class RealizedCostsOut(ExpectedCostsOut):
    fraud_count: int
    caught_fraud_count: int
    missed_fraud_count: int
    precision: float | None
    recall: float | None


class BatchSummary(BaseModel):
    batch_id: str
    review_cost: float
    transaction_count: int
    flagged_count: int
    flagged_rate: float
    total_amount: float
    flagged_amount: float
    expected: ExpectedCostsOut
    realized: RealizedCostsOut | None


class QueueItem(BaseModel):
    row_id: int
    time: float
    amount: float
    fraud_probability: float
    expected_loss: float
    top_reasons: list[Reason]
    actual_class: Literal[0, 1] | None


class QueuePage(BaseModel):
    batch_id: str
    review_cost: float
    total: int
    page: int
    page_size: int
    items: list[QueueItem]


class TransactionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    Time: Finite
    V1: Finite
    V2: Finite
    V3: Finite
    V4: Finite
    V5: Finite
    V6: Finite
    V7: Finite
    V8: Finite
    V9: Finite
    V10: Finite
    V11: Finite
    V12: Finite
    V13: Finite
    V14: Finite
    V15: Finite
    V16: Finite
    V17: Finite
    V18: Finite
    V19: Finite
    V20: Finite
    V21: Finite
    V22: Finite
    V23: Finite
    V24: Finite
    V25: Finite
    V26: Finite
    V27: Finite
    V28: Finite
    Amount: Annotated[float, Field(ge=0, allow_inf_nan=False)]


class ScoreRequest(BaseModel):
    review_cost: ReviewCost = DEFAULT_REVIEW_COST
    transactions: Annotated[
        list[TransactionInput], Field(min_length=1, max_length=MAX_SCORE_TRANSACTIONS)
    ]


class ScoreResult(BaseModel):
    index: int
    fraud_probability: float
    expected_loss: float
    flagged: bool
    top_reasons: list[Reason]


class ScoreResponse(BaseModel):
    model_version: str
    review_cost: float
    results: list[ScoreResult]
