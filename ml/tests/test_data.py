import numpy as np
import pandas as pd

from fraudlens_ml.data import chronological_split
from fraudlens_ml.stub import generate_synthetic_transactions


def test_splits_are_strictly_ordered_in_time() -> None:
    split = chronological_split(generate_synthetic_transactions(20_000, seed=1))

    assert split.train["Time"].max() < split.validation["Time"].min()
    assert split.validation["Time"].max() < split.test["Time"].min()


def test_split_keeps_every_row_exactly_once() -> None:
    frame = generate_synthetic_transactions(5_000, seed=2)

    split = chronological_split(frame)

    assert len(split.train) + len(split.validation) + len(split.test) == len(frame)


def test_rows_sharing_a_timestamp_stay_in_the_same_split() -> None:
    frame = generate_synthetic_transactions(1_000, seed=3)
    frame["Time"] = np.repeat(np.arange(100), 10).astype(float)

    split = chronological_split(frame)

    parts = [set(part["Time"]) for part in (split.train, split.validation, split.test)]
    assert parts[0].isdisjoint(parts[1]) and parts[1].isdisjoint(parts[2])


def test_split_does_not_depend_on_input_row_order() -> None:
    frame = generate_synthetic_transactions(4_000, seed=4)
    shuffled = frame.sample(frac=1.0, random_state=0)

    expected = chronological_split(frame)
    actual = chronological_split(shuffled)

    pd.testing.assert_frame_equal(expected.test, actual.test)


def test_split_maximizes_the_smaller_evaluation_fraud_count() -> None:
    frame = pd.DataFrame({"Time": np.arange(1_000), "Class": np.zeros(1_000, dtype=int)})
    frame.loc[[660, 800, 830, 840], "Class"] = 1

    split = chronological_split(frame)

    assert [len(split.train), len(split.validation), len(split.test)] == [660, 170, 170]
    assert split.validation["Class"].sum() == split.test["Class"].sum() == 2
