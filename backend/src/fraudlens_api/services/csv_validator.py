import io
from dataclasses import dataclass

import numpy as np
import pandas as pd
from fraudlens_ml.schema import INPUT_COLUMNS, LABEL_COLUMN

from fraudlens_api.errors import MAX_ERROR_DETAILS, ApiError
from fraudlens_api.schemas import ErrorDetail

NON_NEGATIVE_COLUMNS = ("Time", "Amount")


@dataclass(frozen=True)
class UploadLimits:
    max_bytes: int
    max_rows: int


@dataclass(frozen=True)
class ParsedBatch:
    inputs: pd.DataFrame
    labels: np.ndarray | None


def parse_batch_csv(content: bytes, limits: UploadLimits) -> ParsedBatch:
    if len(content) > limits.max_bytes:
        raise ApiError(413, "file_too_large", f"The file exceeds {limits.max_bytes // 2**20} MB.")
    raw = _read_as_text_table(content)
    _require_columns(raw)
    if len(raw) > limits.max_rows:
        raise ApiError(413, "too_many_rows", f"The file has more than {limits.max_rows} rows.")
    numeric = {column: pd.to_numeric(raw[column], errors="coerce") for column in INPUT_COLUMNS}
    problems = _find_numeric_problems(numeric)
    labels = _parse_labels(raw, problems)
    if problems:
        raise ApiError(400, "invalid_values", "Some values are not valid.", problems)
    inputs = pd.DataFrame(numeric, columns=INPUT_COLUMNS).astype("float64")
    return ParsedBatch(inputs=inputs, labels=labels)


def _read_as_text_table(content: bytes) -> pd.DataFrame:
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise ApiError(400, "invalid_file", "The file is not valid UTF-8 text.") from error
    if not text.strip():
        raise ApiError(400, "empty_file", "The file is empty.")
    try:
        table = pd.read_csv(io.StringIO(text), dtype=str, keep_default_na=False)
    except (pd.errors.ParserError, pd.errors.EmptyDataError) as error:
        raise ApiError(400, "invalid_file", "The file could not be parsed as CSV.") from error
    if table.empty:
        raise ApiError(400, "empty_file", "The file has a header but no data rows.")
    return table


def _require_columns(raw: pd.DataFrame) -> None:
    missing = [column for column in INPUT_COLUMNS if column not in raw.columns]
    if missing:
        details = [ErrorDetail(message="Required column is missing.", column=c) for c in missing]
        raise ApiError(400, "missing_columns", "Required columns are missing.", details)


def _find_numeric_problems(numeric: dict[str, pd.Series]) -> list[ErrorDetail]:
    problems: list[ErrorDetail] = []
    for column, values in numeric.items():
        invalid = ~np.isfinite(values.to_numpy())
        message = "Value must be a finite number"
        if column in NON_NEGATIVE_COLUMNS:
            invalid |= values.to_numpy() < 0
            message += " that is not negative"
        problems.extend(_describe(column, invalid, message))
        if len(problems) >= MAX_ERROR_DETAILS:
            break
    return problems[:MAX_ERROR_DETAILS]


def _parse_labels(raw: pd.DataFrame, problems: list[ErrorDetail]) -> np.ndarray | None:
    if LABEL_COLUMN not in raw.columns:
        return None
    labels = pd.to_numeric(raw[LABEL_COLUMN], errors="coerce").to_numpy()
    invalid = ~np.isin(labels, (0, 1))
    problems.extend(_describe(LABEL_COLUMN, invalid, "Class must be 0 or 1"))
    del problems[MAX_ERROR_DETAILS:]
    return None if invalid.any() else labels.astype("int64")


def _describe(column: str, invalid: np.ndarray, message: str) -> list[ErrorDetail]:
    rows = np.flatnonzero(invalid)[:MAX_ERROR_DETAILS] + 1
    return [ErrorDetail(message=message, row=int(row), column=column) for row in rows]
