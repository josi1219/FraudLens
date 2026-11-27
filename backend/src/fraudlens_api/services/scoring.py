import numpy as np
import pandas as pd
from fraudlens_ml.inference import FraudModel
from fraudlens_ml.inference import Reason as ModelReason
from fraudlens_ml.policy import expected_loss, flag_by_expected_loss
from fraudlens_ml.rounding import round_money, round_probability
from fraudlens_ml.schema import INPUT_COLUMNS

from fraudlens_api.schemas import ScoreRequest, ScoreResponse, ScoreResult
from fraudlens_api.services.reasons import to_reason_schemas

SCORE_REASON_COUNT = 5


class ScoringService:
    def __init__(self, model: FraudModel, model_version: str) -> None:
        self._model = model
        self._model_version = model_version

    def score(self, request: ScoreRequest) -> ScoreResponse:
        rows = [transaction.model_dump() for transaction in request.transactions]
        transactions = pd.DataFrame(rows, columns=INPUT_COLUMNS)
        scored = self._model.predict(transactions, top_k=SCORE_REASON_COUNT)
        losses = expected_loss(scored.probabilities, transactions["Amount"].to_numpy())
        flagged = flag_by_expected_loss(losses, request.review_cost)
        return ScoreResponse(
            model_version=self._model_version,
            review_cost=request.review_cost,
            results=[
                _result(index, scored.probabilities, losses, flagged, scored.reasons)
                for index in range(len(transactions))
            ],
        )


def _result(
    index: int,
    probabilities: np.ndarray,
    losses: np.ndarray,
    flagged: np.ndarray,
    reasons: list[list[ModelReason]],
) -> ScoreResult:
    return ScoreResult(
        index=index,
        fraud_probability=round_probability(probabilities[index]),
        expected_loss=round_money(losses[index]),
        flagged=bool(flagged[index]),
        top_reasons=to_reason_schemas(reasons[index]),
    )
