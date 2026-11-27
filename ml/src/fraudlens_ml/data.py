import hashlib
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

from fraudlens_ml.schema import INPUT_COLUMNS, LABEL_COLUMN

MIN_SPLIT_FRAUDS = 60
SPLIT_FRACTIONS: list[tuple[float, float]] = [(0.70, 0.15), (0.65, 0.175), (0.60, 0.20)]


@dataclass(frozen=True)
class ChronologicalSplit:
    train: pd.DataFrame
    validation: pd.DataFrame
    test: pd.DataFrame


def load_transactions(path: Path) -> pd.DataFrame:
    frame = pd.read_parquet(path) if path.suffix == ".parquet" else pd.read_csv(path)
    missing = [column for column in [*INPUT_COLUMNS, LABEL_COLUMN] if column not in frame.columns]
    if missing:
        raise ValueError(f"{path} is missing columns: {', '.join(missing)}")
    frame = frame[[*INPUT_COLUMNS, LABEL_COLUMN]].copy()
    frame[LABEL_COLUMN] = frame[LABEL_COLUMN].astype(str).astype(int)
    return frame.astype({column: "float64" for column in INPUT_COLUMNS})


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while chunk := handle.read(1 << 20):
            digest.update(chunk)
    return digest.hexdigest()


def chronological_split(frame: pd.DataFrame) -> ChronologicalSplit:
    # Tied Times are ordered by every other column so the split never depends on input row order.
    tie_breakers = [column for column in frame.columns if column != "Time"]
    ordered = frame.sort_values(["Time", *tie_breakers], kind="stable").reset_index(drop=True)
    candidates = [_split_at(ordered, *fractions) for fractions in SPLIT_FRACTIONS]
    return max(candidates, key=_smallest_evaluation_fraud_count)


def _split_at(
    ordered: pd.DataFrame, train_fraction: float, validation_fraction: float
) -> ChronologicalSplit:
    train_end = _cut_between_distinct_times(ordered, int(len(ordered) * train_fraction))
    validation_end = _cut_between_distinct_times(
        ordered, int(len(ordered) * (train_fraction + validation_fraction))
    )
    return ChronologicalSplit(
        train=ordered.iloc[:train_end],
        validation=ordered.iloc[train_end:validation_end],
        test=ordered.iloc[validation_end:],
    )


def _cut_between_distinct_times(ordered: pd.DataFrame, cut: int) -> int:
    times = ordered["Time"].to_numpy()
    while 0 < cut < len(times) and times[cut] == times[cut - 1]:
        cut += 1
    return cut


def _smallest_evaluation_fraud_count(split: ChronologicalSplit) -> int:
    return min(int(split.validation[LABEL_COLUMN].sum()), int(split.test[LABEL_COLUMN].sum()))
