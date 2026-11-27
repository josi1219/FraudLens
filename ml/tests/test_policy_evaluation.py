import numpy as np

from fraudlens_ml.policy_evaluation import fit_threshold


def test_threshold_flags_the_transactions_that_save_more_than_they_cost() -> None:
    scores = np.array([0.9, 0.8, 0.1, 0.05])
    fraud_amounts = np.array([100.0, 0.0, 3.0, 0.0])

    threshold = fit_threshold(scores, fraud_amounts, review_cost=5.0)

    assert (scores >= threshold).tolist() == [True, False, False, False]


def test_threshold_flags_nothing_when_review_costs_more_than_any_saving() -> None:
    scores = np.array([0.9, 0.8])
    fraud_amounts = np.array([2.0, 1.0])

    threshold = fit_threshold(scores, fraud_amounts, review_cost=5.0)

    assert not (scores >= threshold).any()


def test_threshold_never_splits_a_group_of_tied_scores() -> None:
    scores = np.array([0.5, 0.5, 0.5, 0.1])
    fraud_amounts = np.array([50.0, 0.0, 0.0, 0.0])

    threshold = fit_threshold(scores, fraud_amounts, review_cost=5.0)

    assert (scores >= threshold).tolist() == [True, True, True, False]
