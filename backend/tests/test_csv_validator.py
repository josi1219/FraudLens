import numpy as np
import pandas as pd
import pytest
from fraudlens_ml.schema import INPUT_COLUMNS

from fraudlens_api.errors import MAX_ERROR_DETAILS, ApiError
from fraudlens_api.services.csv_validator import UploadLimits, parse_batch_csv

LIMITS = UploadLimits(max_bytes=10 * 2**20, max_rows=20_000)


def to_csv(frame: pd.DataFrame) -> bytes:
    return frame.to_csv(index=False).encode()


def expect_error(content: bytes, code: str, limits: UploadLimits = LIMITS) -> ApiError:
    with pytest.raises(ApiError) as caught:
        parse_batch_csv(content, limits)
    assert caught.value.code == code
    return caught.value


def test_valid_file_with_labels(demo_frame: pd.DataFrame) -> None:
    parsed = parse_batch_csv(to_csv(demo_frame), LIMITS)

    assert list(parsed.inputs.columns) == INPUT_COLUMNS
    assert len(parsed.inputs) == len(demo_frame)
    assert parsed.labels is not None
    assert parsed.labels.tolist() == demo_frame["Class"].tolist()


def test_file_without_class_column_has_no_labels(demo_frame: pd.DataFrame) -> None:
    parsed = parse_batch_csv(to_csv(demo_frame.drop(columns="Class")), LIMITS)

    assert parsed.labels is None


def test_utf8_bom_is_accepted(demo_frame: pd.DataFrame) -> None:
    parsed = parse_batch_csv(b"\xef\xbb\xbf" + to_csv(demo_frame.head(3)), LIMITS)

    assert len(parsed.inputs) == 3


@pytest.mark.parametrize("content", [b"", b"  \n \n"])
def test_blank_file_is_empty(content: bytes) -> None:
    expect_error(content, "empty_file")


def test_header_only_file_is_empty(demo_frame: pd.DataFrame) -> None:
    expect_error(to_csv(demo_frame.head(0)), "empty_file")


def test_non_utf8_bytes_are_rejected() -> None:
    expect_error(b"\xff\xfe\x00bad", "invalid_file")


def test_missing_columns_are_all_listed(demo_frame: pd.DataFrame) -> None:
    error = expect_error(to_csv(demo_frame.drop(columns=["V3", "Amount"])), "missing_columns")

    assert error.status_code == 400
    assert error.details is not None
    assert [detail.column for detail in error.details] == ["V3", "Amount"]


def test_too_many_rows_is_413(demo_frame: pd.DataFrame) -> None:
    error = expect_error(
        to_csv(demo_frame.head(11)), "too_many_rows", UploadLimits(LIMITS.max_bytes, 10)
    )

    assert error.status_code == 413


def test_too_large_file_is_413_before_parsing() -> None:
    error = expect_error(b"x" * 11, "file_too_large", UploadLimits(10, LIMITS.max_rows))

    assert error.status_code == 413


def test_invalid_values_report_one_based_rows(demo_frame: pd.DataFrame) -> None:
    table = demo_frame.head(12).astype(object)
    table.loc[table.index[10], "Amount"] = -3
    table.loc[table.index[1], "V5"] = "abc"
    table.loc[table.index[3], "Class"] = 2

    error = expect_error(to_csv(table), "invalid_values")

    assert error.status_code == 400
    assert error.details is not None
    found = {(detail.row, detail.column) for detail in error.details}
    assert found == {(11, "Amount"), (2, "V5"), (4, "Class")}


@pytest.mark.parametrize("bad", ["nan", "inf", "-inf", ""])
def test_non_finite_and_blank_numbers_are_rejected(demo_frame: pd.DataFrame, bad: str) -> None:
    table = demo_frame.head(3).astype(object)
    table.loc[table.index[0], "V1"] = bad

    error = expect_error(to_csv(table), "invalid_values")

    assert error.details is not None
    assert (error.details[0].row, error.details[0].column) == (1, "V1")


def test_error_details_are_capped(demo_frame: pd.DataFrame) -> None:
    table = demo_frame.head(60).copy()
    table["Amount"] = -1.0

    error = expect_error(to_csv(table), "invalid_values")

    assert error.details is not None
    assert len(error.details) == MAX_ERROR_DETAILS
    assert [detail.row for detail in error.details] == list(range(1, MAX_ERROR_DETAILS + 1))


def test_negative_time_is_rejected(demo_frame: pd.DataFrame) -> None:
    table = demo_frame.head(2).copy()
    table.loc[table.index[1], "Time"] = np.float64(-1)

    error = expect_error(to_csv(table), "invalid_values")

    assert error.details is not None
    assert (error.details[0].row, error.details[0].column) == (2, "Time")
