from datetime import UTC, datetime

import numpy as np
import pandas as pd
import pytest

from fraudlens_api.services.batch_store import StoredBatch
from fraudlens_api.services.review_queue import flag_rows, order_flagged_positions, summarize


def make_batch(
    amounts: list[float], probabilities: list[float], labels: list[int] | None = None
) -> StoredBatch:
    inputs = pd.DataFrame({"Time": np.arange(len(amounts), dtype=float), "Amount": amounts})
    moment = datetime(2026, 1, 1, tzinfo=UTC)
    return StoredBatch(
        batch_id="b",
        filename="f.csv",
        created_at=moment,
        expires_at=moment,
        inputs=inputs,
        probabilities=np.array(probabilities),
        labels=None if labels is None else np.array(labels),
    )


def test_transaction_exactly_at_review_cost_is_flagged() -> None:
    batch = make_batch([100.0, 50.0, 40.0], [0.05, 0.1, 0.1])

    flagged = flag_rows(batch, review_cost=5.0)

    assert flagged.mask.tolist() == [True, True, False]


def test_equal_scores_are_ordered_by_row_id_for_every_sort() -> None:
    batch = make_batch([100.0, 100.0, 100.0, 100.0], [0.5, 0.5, 0.5, 0.5])
    flagged = flag_rows(batch, review_cost=5.0)

    for sort_by in ("expected_loss", "fraud_probability", "amount"):
        for order in ("asc", "desc"):
            positions = order_flagged_positions(batch, flagged, sort_by, order)  # type: ignore[arg-type]
            assert positions.tolist() == [0, 1, 2, 3], (sort_by, order)


def test_descending_expected_loss_order() -> None:
    batch = make_batch([10.0, 200.0, 100.0, 1.0], [0.9, 0.5, 0.5, 0.9])
    flagged = flag_rows(batch, review_cost=5.0)

    descending = order_flagged_positions(batch, flagged, "expected_loss", "desc")
    ascending = order_flagged_positions(batch, flagged, "expected_loss", "asc")

    assert descending.tolist() == [1, 2, 0]
    assert ascending.tolist() == [0, 2, 1]


def test_summary_expected_costs_golden_values() -> None:
    batch = make_batch([100.0, 10.0, 50.0], [0.1, 0.5, 0.2])

    summary = summarize(batch, review_cost=5.0)

    assert summary.flagged_count == 3
    assert summary.expected.baseline_loss == 25.0
    assert summary.expected.policy_loss == 15.0
    assert summary.expected.net_savings == 10.0
    assert summary.realized is None


def test_summary_realized_costs_use_labels() -> None:
    batch = make_batch([1000.0, 20.0, 300.0, 10.0], [0.9, 0.001, 0.4, 0.001], [1, 0, 1, 0])

    summary = summarize(batch, review_cost=5.0)

    assert summary.flagged_count == 2
    assert summary.realized is not None
    assert summary.realized.baseline_loss == 1300.0
    assert summary.realized.policy_loss == 10.0
    assert summary.realized.net_savings == 1290.0
    assert summary.realized.caught_fraud_count == 2
    assert summary.realized.precision == 1.0
    assert summary.realized.recall == 1.0


def test_summary_without_flags_has_no_precision() -> None:
    batch = make_batch([10.0, 10.0], [0.01, 0.01], [0, 1])

    summary = summarize(batch, review_cost=500.0)

    assert summary.flagged_count == 0
    assert summary.realized is not None
    assert summary.realized.precision is None
    assert summary.realized.recall == pytest.approx(0.0)
    assert summary.realized.policy_loss == 10.0
