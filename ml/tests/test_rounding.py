import pytest

from fraudlens_ml.rounding import round_money, round_probability


@pytest.mark.parametrize(
    ("value", "expected"), [(2.675, 2.68), (0.125, 0.13), (1.005, 1.01), (0.0, 0.0), (46.0, 46.0)]
)
def test_round_money_rounds_half_up_to_two_decimals(value: float, expected: float) -> None:
    assert round_money(value) == expected


def test_round_probability_keeps_six_decimals() -> None:
    assert round_probability(0.6666665) == 0.666667
