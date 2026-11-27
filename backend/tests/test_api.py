import csv
import io
import json
from typing import Any

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from tests.conftest import FIXTURES_DIR, ClientFactory

API = "/api/v1"
ERROR_CODES = {
    "validation_error",
    "invalid_file",
    "empty_file",
    "missing_columns",
    "invalid_values",
    "file_too_large",
    "too_many_rows",
    "batch_not_found",
    "not_found",
    "internal_error",
}


def csv_bytes(frame: pd.DataFrame) -> bytes:
    return frame.to_csv(index=False).encode()


def upload(client: TestClient, content: bytes, name: str = "batch.csv") -> Any:
    return client.post(f"{API}/batches", files={"file": (name, content, "text/csv")})


def assert_error(response: Any, status: int, code: str) -> dict[str, Any]:
    assert response.status_code == status, response.text
    body = response.json()
    assert set(body) == {"error"}
    assert body["error"]["code"] == code
    assert body["error"]["code"] in ERROR_CODES
    assert isinstance(body["error"]["message"], str)
    return body["error"]  # type: ignore[no-any-return]


def demo_batch_id(client: TestClient) -> str:
    response = client.post(f"{API}/batches/demo")
    assert response.status_code == 201
    return response.json()["batch_id"]  # type: ignore[no-any-return]


def test_health(client: TestClient) -> None:
    body = client.get(f"{API}/health").json()

    assert body == {"status": "ok", "model_version": "0.0.0-stub", "model_is_stub": True}


def test_model_card_has_metadata_and_metrics(client: TestClient) -> None:
    body = client.get(f"{API}/model").json()

    assert body["metadata"]["is_stub"] is True
    policies = {entry["policy"] for entry in body["metrics"]["policy_comparison"]["policies"]}
    assert policies == {"flag_nothing", "amount_rule", "probability_rule", "expected_loss_rule"}


def test_demo_batch_flow(client: TestClient) -> None:
    created = client.post(f"{API}/batches/demo").json()

    assert created["filename"] == "demo_batch.csv"
    assert created["has_labels"] is True
    assert created["model_version"] == "0.0.0-stub"
    assert created["row_count"] > 0
    summary = client.get(f"{API}/batches/{created['batch_id']}/summary").json()
    assert summary["transaction_count"] == created["row_count"]
    assert summary["review_cost"] == 5.0
    assert summary["realized"] is not None


def test_summary_follows_review_cost(client: TestClient) -> None:
    batch_id = demo_batch_id(client)

    flagged = [
        client.get(f"{API}/batches/{batch_id}/summary", params={"review_cost": cost}).json()[
            "flagged_count"
        ]
        for cost in (0.5, 5, 50, 500)
    ]

    assert flagged == sorted(flagged, reverse=True)
    assert flagged[0] > flagged[-1]


def test_queue_matches_summary_and_pages_do_not_overlap(client: TestClient) -> None:
    batch_id = demo_batch_id(client)
    summary = client.get(f"{API}/batches/{batch_id}/summary").json()

    first = client.get(f"{API}/batches/{batch_id}/queue", params={"page_size": 10}).json()
    second = client.get(
        f"{API}/batches/{batch_id}/queue", params={"page_size": 10, "page": 2}
    ).json()

    assert first["total"] == summary["flagged_count"]
    first_ids = [item["row_id"] for item in first["items"]]
    second_ids = [item["row_id"] for item in second["items"]]
    assert len(first_ids) == 10
    assert not set(first_ids) & set(second_ids)
    losses = [item["expected_loss"] for item in first["items"]]
    assert losses == sorted(losses, reverse=True)
    for item in first["items"]:
        assert len(item["top_reasons"]) <= 5
        magnitudes = [abs(reason["contribution"]) for reason in item["top_reasons"]]
        assert magnitudes == sorted(magnitudes, reverse=True)


def test_queue_sorting_and_page_past_the_end(client: TestClient) -> None:
    batch_id = demo_batch_id(client)

    by_amount = client.get(
        f"{API}/batches/{batch_id}/queue", params={"sort_by": "amount", "order": "asc"}
    ).json()
    beyond = client.get(f"{API}/batches/{batch_id}/queue", params={"page": 9999}).json()

    amounts = [item["amount"] for item in by_amount["items"]]
    assert amounts == sorted(amounts)
    assert beyond["items"] == []
    assert beyond["total"] == by_amount["total"]


def test_export_lists_every_flagged_row(client: TestClient) -> None:
    batch_id = demo_batch_id(client)
    summary = client.get(f"{API}/batches/{batch_id}/summary").json()

    response = client.get(f"{API}/batches/{batch_id}/export")

    assert response.headers["content-type"].startswith("text/csv")
    assert "attachment" in response.headers["content-disposition"]
    rows = list(csv.DictReader(io.StringIO(response.text)))
    assert len(rows) == summary["flagged_count"]
    assert list(rows[0]) == [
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


def test_demo_sample_csv_is_a_valid_upload(client: TestClient) -> None:
    sample = client.get(f"{API}/demo/sample.csv")

    assert sample.headers["content-type"].startswith("text/csv")
    assert upload(client, sample.content).status_code == 201


def test_upload_without_labels_has_no_realized_costs(
    client: TestClient, demo_frame: pd.DataFrame
) -> None:
    response = upload(client, csv_bytes(demo_frame.drop(columns="Class").head(200)))
    created = response.json()

    assert response.status_code == 201
    assert created["has_labels"] is False
    assert created["row_count"] == 200
    summary = client.get(f"{API}/batches/{created['batch_id']}/summary").json()
    assert "realized" not in summary or summary["realized"] is None
    queue = client.get(f"{API}/batches/{created['batch_id']}/queue").json()
    assert all(
        "actual_class" not in item or item["actual_class"] is None for item in queue["items"]
    )


def test_upload_errors_use_the_envelope(client: TestClient, demo_frame: pd.DataFrame) -> None:
    missing = upload(client, csv_bytes(demo_frame.drop(columns="V9")))
    error = assert_error(missing, 400, "missing_columns")
    assert error["details"][0]["column"] == "V9"

    broken = demo_frame.head(5).astype(object)
    broken.loc[broken.index[2], "Amount"] = "oops"
    error = assert_error(upload(client, csv_bytes(broken)), 400, "invalid_values")
    assert (error["details"][0]["row"], error["details"][0]["column"]) == (3, "Amount")

    assert_error(upload(client, b""), 400, "empty_file")


def test_missing_file_part_is_a_validation_error(client: TestClient) -> None:
    assert_error(client.post(f"{API}/batches"), 422, "validation_error")


def test_oversized_upload_is_rejected(make_client: ClientFactory, demo_frame: pd.DataFrame) -> None:
    client = make_client(max_upload_mb=1)
    padded = demo_frame.head(3).assign(filler="x" * 1_200_000)

    assert_error(upload(client, csv_bytes(padded)), 413, "file_too_large")


def test_row_limit_is_enforced(make_client: ClientFactory, demo_frame: pd.DataFrame) -> None:
    client = make_client(max_rows=50)

    assert_error(upload(client, csv_bytes(demo_frame.head(51))), 413, "too_many_rows")
    assert upload(client, csv_bytes(demo_frame.head(50))).status_code == 201


def test_unknown_batch_is_404(client: TestClient) -> None:
    for suffix in ("summary", "queue", "export"):
        assert_error(client.get(f"{API}/batches/missing/{suffix}"), 404, "batch_not_found")


@pytest.mark.parametrize(
    "params",
    [
        {"review_cost": 0.4},
        {"review_cost": 501},
        {"review_cost": "abc"},
        {"page": 0},
        {"page_size": 101},
        {"sort_by": "nonsense"},
        {"order": "sideways"},
    ],
)
def test_invalid_query_values_are_validation_errors(
    client: TestClient, params: dict[str, Any]
) -> None:
    batch_id = demo_batch_id(client)

    assert_error(
        client.get(f"{API}/batches/{batch_id}/queue", params=params), 422, "validation_error"
    )


def test_unknown_api_path_is_a_json_404(client: TestClient) -> None:
    assert_error(client.get(f"{API}/nope"), 404, "not_found")
    assert_error(client.get("/api/other"), 404, "not_found")


def test_score_matches_the_contract_fixture(client: TestClient) -> None:
    request = json.loads((FIXTURES_DIR / "score-request.json").read_text())

    body = client.post(f"{API}/score", json=request).json()

    assert body["model_version"] == "0.0.0-stub"
    assert body["review_cost"] == request["review_cost"]
    assert [result["index"] for result in body["results"]] == [0]
    result = body["results"][0]
    assert 0 <= result["fraud_probability"] <= 1
    assert result["flagged"] == (result["expected_loss"] >= request["review_cost"])
    assert 1 <= len(result["top_reasons"]) <= 5


def test_score_agrees_with_batch_scoring(client: TestClient, demo_frame: pd.DataFrame) -> None:
    rows = demo_frame.head(3)
    batch = upload(client, csv_bytes(rows)).json()
    queue = client.get(
        f"{API}/batches/{batch['batch_id']}/queue", params={"review_cost": 0.5}
    ).json()
    transactions = rows.drop(columns="Class").to_dict(orient="records")

    scored = client.post(f"{API}/score", json={"review_cost": 0.5, "transactions": transactions})

    by_row = {item["row_id"]: item["fraud_probability"] for item in queue["items"]}
    for result in scored.json()["results"]:
        row_id = result["index"] + 1
        if row_id in by_row:
            assert result["fraud_probability"] == by_row[row_id]


def test_score_rejects_bad_requests(client: TestClient) -> None:
    request = json.loads((FIXTURES_DIR / "score-request.json").read_text())
    transaction = request["transactions"][0]

    assert_error(client.post(f"{API}/score", json={"transactions": []}), 422, "validation_error")
    extra = {"transactions": [{**transaction, "Class": 1}]}
    assert_error(client.post(f"{API}/score", json=extra), 422, "validation_error")
    negative = {"transactions": [{**transaction, "Amount": -1}]}
    assert_error(client.post(f"{API}/score", json=negative), 422, "validation_error")
    too_many = {"transactions": [transaction] * 1001}
    assert_error(client.post(f"{API}/score", json=too_many), 422, "validation_error")
    cheap = {"review_cost": 0.1, "transactions": [transaction]}
    assert_error(client.post(f"{API}/score", json=cheap), 422, "validation_error")


def test_unexpected_failure_is_a_500_envelope(client: TestClient) -> None:
    def explode(_: object) -> None:
        raise RuntimeError("secret internal detail")

    client.app.state.services.scoring.score = explode  # type: ignore[attr-defined, method-assign]
    request = json.loads((FIXTURES_DIR / "score-request.json").read_text())

    error = assert_error(client.post(f"{API}/score", json=request), 500, "internal_error")

    assert "secret" not in error["message"]


def test_frontend_is_served_only_when_the_static_dir_exists(
    make_client: ClientFactory, tmp_path: Any
) -> None:
    assert_error(make_client().get("/"), 404, "not_found")

    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>app</html>")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)")
    (tmp_path.parent / "secret.txt").write_text("secret")
    client = make_client(static_dir=tmp_path)

    assert client.get("/").text == "<html>app</html>"
    assert client.get("/review/some/route").text == "<html>app</html>"
    asset = client.get("/assets/app.js")
    assert asset.text == "console.log(1)"
    assert "immutable" in asset.headers["cache-control"]
    assert client.get("/").headers["cache-control"] == "no-cache"
    assert "secret" not in client.get("/../secret.txt").text
    assert "secret" not in client.get("/%2e%2e/secret.txt").text
    assert_error(client.get(f"{API}/nope"), 404, "not_found")
    assert client.get(f"{API}/health").status_code == 200
