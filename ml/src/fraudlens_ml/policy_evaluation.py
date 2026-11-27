from dataclasses import dataclass

import numpy as np

from fraudlens_ml.policy import (
    RealizedCosts,
    expected_loss,
    flag_by_expected_loss,
    realized_costs,
)
from fraudlens_ml.report import CostSweepPoint, PolicyComparison, PolicyResult, SweepSavings
from fraudlens_ml.rounding import round_money, round_probability

SWEPT_POLICIES = ("amount_rule", "probability_rule", "expected_loss_rule")
REVIEW_COST_GRID = [0.5, 1.0, 2.0, 5.0, 10.0, 25.0, 50.0, 100.0, 250.0, 500.0]
POLICY_DESCRIPTIONS = {
    "flag_nothing": "Review nothing and absorb every fraud.",
    "amount_rule": "Flag transactions at or above an amount fitted on validation.",
    "probability_rule": "Flag transactions at or above a probability fitted on validation.",
    "expected_loss_rule": "Flag when probability times amount reaches the review cost.",
}


@dataclass(frozen=True)
class ScoredSplit:
    labels: np.ndarray
    amounts: np.ndarray
    probabilities: np.ndarray


def fit_threshold(scores: np.ndarray, fraud_amounts: np.ndarray, review_cost: float) -> float:
    order = np.argsort(-scores, kind="stable")
    sorted_scores = scores[order]
    savings = np.cumsum(fraud_amounts[order]) - review_cost * np.arange(1, len(scores) + 1)
    ends_a_tie_group = np.append(sorted_scores[:-1] != sorted_scores[1:], True)
    savings = np.where(ends_a_tie_group, savings, -np.inf)
    best = int(np.argmax(savings))
    return float(sorted_scores[best]) if savings[best] > 0 else float("inf")


def flag_with_each_policy(
    validation: ScoredSplit, test: ScoredSplit, review_cost: float
) -> dict[str, np.ndarray]:
    validation_fraud_amounts = validation.amounts * (validation.labels == 1)
    amount_threshold = fit_threshold(validation.amounts, validation_fraud_amounts, review_cost)
    probability_threshold = fit_threshold(
        validation.probabilities, validation_fraud_amounts, review_cost
    )
    losses = expected_loss(test.probabilities, test.amounts)
    return {
        "flag_nothing": np.zeros(len(test.labels), dtype=bool),
        "amount_rule": test.amounts >= amount_threshold,
        "probability_rule": test.probabilities >= probability_threshold,
        "expected_loss_rule": flag_by_expected_loss(losses, review_cost),
    }


def compare_policies(
    validation: ScoredSplit, test: ScoredSplit, review_cost: float
) -> PolicyComparison:
    flags = flag_with_each_policy(validation, test, review_cost)
    costs = {
        name: realized_costs(test.labels, test.amounts, flagged, review_cost)
        for name, flagged in flags.items()
    }
    return PolicyComparison(
        review_cost=review_cost,
        baseline_loss=round_money(costs["flag_nothing"].baseline_loss),
        policies=[_policy_result(name, flags[name], costs[name]) for name in POLICY_DESCRIPTIONS],
    )


def sweep_review_costs(validation: ScoredSplit, test: ScoredSplit) -> list[CostSweepPoint]:
    points = []
    for review_cost in REVIEW_COST_GRID:
        flags = flag_with_each_policy(validation, test, review_cost)
        savings = {
            name: round_money(
                realized_costs(test.labels, test.amounts, flags[name], review_cost).net_savings
            )
            for name in SWEPT_POLICIES
        }
        points.append(CostSweepPoint(review_cost, SweepSavings(**savings)))
    return points


def _policy_result(name: str, flagged: np.ndarray, costs: RealizedCosts) -> PolicyResult:
    return PolicyResult(
        policy=name,
        description=POLICY_DESCRIPTIONS[name],
        flagged_count=int(flagged.sum()),
        caught_fraud_count=costs.caught_fraud_count,
        missed_fraud_count=costs.missed_fraud_count,
        precision=None if costs.precision is None else round_probability(costs.precision),
        recall=None if costs.recall is None else round_probability(costs.recall),
        policy_loss=round_money(costs.policy_loss),
        net_savings=round_money(costs.net_savings),
    )
