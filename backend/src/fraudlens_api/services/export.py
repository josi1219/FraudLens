import csv
import io

import numpy as np
from fraudlens_ml.inference import Reason
from fraudlens_ml.rounding import round_money, round_probability

from fraudlens_api.services.batch_store import StoredBatch

EXPORT_HEADER = [
    "row_id",
    "time",
    "amount",
    "fraud_probability",
    "expected_loss",
    "reason_1",
    "reason_2",
    "reason_3",
    "actual_class",
]
EXPORT_REASON_COUNT = 3


def format_reason(reason: Reason) -> str:
    return f"{reason.feature} ({reason.contribution:+.2f})"


def build_export_csv(
    batch: StoredBatch,
    positions: np.ndarray,
    expected_losses: np.ndarray,
    reasons: list[list[Reason]],
) -> str:
    output = io.StringIO()
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(EXPORT_HEADER)
    for position, row_reasons in zip(positions, reasons, strict=True):
        writer.writerow(
            [
                int(position) + 1,
                format(batch.inputs["Time"].iat[position], ".10g"),
                f"{round_money(batch.amounts[position]):.2f}",
                f"{round_probability(batch.probabilities[position]):.6f}",
                f"{round_money(expected_losses[position]):.2f}",
                *_reason_cells(row_reasons),
                "" if batch.labels is None else int(batch.labels[position]),
            ]
        )
    return output.getvalue()


def _reason_cells(reasons: list[Reason]) -> list[str]:
    cells = [format_reason(reason) for reason in reasons[:EXPORT_REASON_COUNT]]
    return cells + [""] * (EXPORT_REASON_COUNT - len(cells))
