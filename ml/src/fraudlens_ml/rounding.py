from decimal import ROUND_HALF_UP, Decimal


def round_money(value: float) -> float:
    return _round_half_up(value, "0.01")


def round_probability(value: float) -> float:
    return _round_half_up(value, "0.000001")


def _round_half_up(value: float, quantum: str) -> float:
    return float(Decimal(repr(float(value))).quantize(Decimal(quantum), rounding=ROUND_HALF_UP))
