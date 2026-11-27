import numpy as np
import pytest

from fraudlens_ml.policy import (
    expected_costs,
    expected_loss,
    flag_by_expected_loss,
    realized_costs,
)

AMOUNTS = np.array([100.0, 20.0, 400.0, 10.0])
PROBABILITIES = np.array([0.30, 0.10, 0.02, 0.60])
LABELS = np.array([1, 0, 0, 1])


def test_expected_loss_multiplies_probability_by_amount() -> None:
    np.testing.assert_allclose(expected_loss(PROBABILITIES, AMOUNTS), [30.0, 2.0, 8.0, 6.0])


@pytest.mark.parametrize(
    ("review_cost", "expected_flags"),
    [(5.0, [True, False, True, True]), (10.0, [True, False, False, False])],
)
def test_flags_transactions_whose_expected_loss_reaches_review_cost(
    review_cost: float, expected_flags: list[bool]
) -> None:
    flagged = flag_by_expected_loss(expected_loss(PROBABILITIES, AMOUNTS), review_cost)

    assert flagged.tolist() == expected_flags


def test_flags_transaction_at_exactly_the_review_cost() -> None:
    assert flag_by_expected_loss(np.array([5.0]), 5.0).tolist() == [True]


@pytest.mark.parametrize(
    ("review_cost", "policy_loss", "net_savings"), [(5.0, 17.0, 29.0), (10.0, 26.0, 20.0)]
)
def test_expected_costs_match_golden_examples(
    review_cost: float, policy_loss: float, net_savings: float
) -> None:
    flagged = flag_by_expected_loss(expected_loss(PROBABILITIES, AMOUNTS), review_cost)

    costs = expected_costs(PROBABILITIES, AMOUNTS, flagged, review_cost)

    assert costs.baseline_loss == pytest.approx(46.0)
    assert costs.policy_loss == pytest.approx(policy_loss)
    assert costs.net_savings == pytest.approx(net_savings)


def test_realized_costs_match_golden_example_at_review_cost_5() -> None:
    flagged = flag_by_expected_loss(expected_loss(PROBABILITIES, AMOUNTS), 5.0)

    costs = realized_costs(LABELS, AMOUNTS, flagged, 5.0)

    assert (costs.fraud_count, costs.caught_fraud_count, costs.missed_fraud_count) == (2, 2, 0)
    assert costs.baseline_loss == pytest.approx(110.0)
    assert costs.policy_loss == pytest.approx(15.0)
    assert costs.net_savings == pytest.approx(95.0)
    assert costs.precision == pytest.approx(2 / 3)
    assert costs.recall == pytest.approx(1.0)


def test_realized_costs_match_golden_example_at_review_cost_10() -> None:
    flagged = flag_by_expected_loss(expected_loss(PROBABILITIES, AMOUNTS), 10.0)

    costs = realized_costs(LABELS, AMOUNTS, flagged, 10.0)

    assert (costs.caught_fraud_count, costs.missed_fraud_count) == (1, 1)
    assert costs.policy_loss == pytest.approx(20.0)
    assert costs.net_savings == pytest.approx(90.0)
    assert (costs.precision, costs.recall) == (pytest.approx(1.0), pytest.approx(0.5))


def test_realized_precision_and_recall_are_none_when_undefined() -> None:
    nothing_flagged = np.zeros(4, dtype=bool)

    costs = realized_costs(np.zeros(4, dtype=int), AMOUNTS, nothing_flagged, 5.0)

    assert costs.precision is None
    assert costs.recall is None
