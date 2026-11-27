from dataclasses import dataclass
from typing import Literal

import numpy as np
from fraudlens_ml.policy import (
    expected_costs,
    expected_loss,
    flag_by_expected_loss,
    realized_costs,
)
from fraudlens_ml.rounding import round_money, round_probability

from fraudlens_api.schemas import BatchSummary, ExpectedCostsOut, RealizedCostsOut
from fraudlens_api.services.batch_store import StoredBatch

SortBy = Literal["expected_loss", "fraud_probability", "amount", "time", "row_id"]
SortOrder = Literal["asc", "desc"]


@dataclass(frozen=True)
class FlaggedRows:
    expected_losses: np.ndarray
    mask: np.ndarray


def flag_rows(batch: StoredBatch, review_cost: float) -> FlaggedRows:
    losses = expected_loss(batch.probabilities, batch.amounts)
    return FlaggedRows(losses, flag_by_expected_loss(losses, review_cost))


def order_flagged_positions(
    batch: StoredBatch, flagged: FlaggedRows, sort_by: SortBy, order: SortOrder
) -> np.ndarray:
    row_ids = np.arange(1, batch.row_count + 1)
    sort_values = {
        "expected_loss": flagged.expected_losses,
        "fraud_probability": batch.probabilities,
        "amount": batch.amounts,
        "time": batch.times,
        "row_id": row_ids,
    }[sort_by]
    primary = -sort_values if order == "desc" else sort_values
    positions = np.flatnonzero(flagged.mask)
    # Ties fall back to row_id ascending for every sort so pagination is deterministic.
    return positions[np.lexsort((row_ids[positions], primary[positions]))]


def summarize(batch: StoredBatch, review_cost: float) -> BatchSummary:
    flagged = flag_rows(batch, review_cost)
    expected = expected_costs(batch.probabilities, batch.amounts, flagged.mask, review_cost)
    realized = None
    if batch.labels is not None:
        realized = realized_costs(batch.labels, batch.amounts, flagged.mask, review_cost)
    flagged_count = int(flagged.mask.sum())
    return BatchSummary(
        batch_id=batch.batch_id,
        review_cost=review_cost,
        transaction_count=batch.row_count,
        flagged_count=flagged_count,
        flagged_rate=round_probability(flagged_count / batch.row_count),
        total_amount=round_money(float(batch.amounts.sum())),
        flagged_amount=round_money(float(batch.amounts[flagged.mask].sum())),
        expected=ExpectedCostsOut(
            baseline_loss=round_money(expected.baseline_loss),
            policy_loss=round_money(expected.policy_loss),
            net_savings=round_money(expected.net_savings),
        ),
        realized=None
        if realized is None
        else RealizedCostsOut(
            baseline_loss=round_money(realized.baseline_loss),
            policy_loss=round_money(realized.policy_loss),
            net_savings=round_money(realized.net_savings),
            fraud_count=realized.fraud_count,
            caught_fraud_count=realized.caught_fraud_count,
            missed_fraud_count=realized.missed_fraud_count,
            precision=None if realized.precision is None else round_probability(realized.precision),
            recall=None if realized.recall is None else round_probability(realized.recall),
        ),
    )
