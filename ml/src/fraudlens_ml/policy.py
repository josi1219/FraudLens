from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class ExpectedCosts:
    baseline_loss: float
    policy_loss: float
    net_savings: float


@dataclass(frozen=True)
class RealizedCosts:
    fraud_count: int
    caught_fraud_count: int
    missed_fraud_count: int
    precision: float | None
    recall: float | None
    baseline_loss: float
    policy_loss: float
    net_savings: float


def expected_loss(probabilities: np.ndarray, amounts: np.ndarray) -> np.ndarray:
    return np.asarray(probabilities * amounts)


def flag_by_expected_loss(expected_losses: np.ndarray, review_cost: float) -> np.ndarray:
    # >= so a transaction at exactly the review cost is flagged (domain-rules.md section 3).
    return expected_losses >= review_cost


def expected_costs(
    probabilities: np.ndarray, amounts: np.ndarray, flagged: np.ndarray, review_cost: float
) -> ExpectedCosts:
    losses = expected_loss(probabilities, amounts)
    baseline_loss = float(losses.sum())
    policy_loss = review_cost * int(flagged.sum()) + float(losses[~flagged].sum())
    return ExpectedCosts(baseline_loss, policy_loss, baseline_loss - policy_loss)


def realized_costs(
    labels: np.ndarray, amounts: np.ndarray, flagged: np.ndarray, review_cost: float
) -> RealizedCosts:
    is_fraud = labels == 1
    fraud_count = int(is_fraud.sum())
    flagged_count = int(flagged.sum())
    caught_fraud_count = int((is_fraud & flagged).sum())
    baseline_loss = float(amounts[is_fraud].sum())
    missed_loss = float(amounts[is_fraud & ~flagged].sum())
    policy_loss = review_cost * flagged_count + missed_loss
    return RealizedCosts(
        fraud_count=fraud_count,
        caught_fraud_count=caught_fraud_count,
        missed_fraud_count=fraud_count - caught_fraud_count,
        precision=caught_fraud_count / flagged_count if flagged_count else None,
        recall=caught_fraud_count / fraud_count if fraud_count else None,
        baseline_loss=baseline_loss,
        policy_loss=policy_loss,
        net_savings=baseline_loss - policy_loss,
    )
