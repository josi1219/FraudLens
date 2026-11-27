"""Smoke test for a running FraudLens deployment. Standard library only.

Usage: python scripts/smoke.py http://localhost:8000 [--frontend] [--wait 60]
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.request

REQUEST_TIMEOUT_SECONDS = 30


class SmokeFailure(Exception):
    pass


def request(base_url: str, path: str, method: str = "GET") -> tuple[int, bytes, str]:
    req = urllib.request.Request(base_url + path, method=method)
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            return (
                response.status,
                response.read(),
                response.headers.get("Content-Type", ""),
            )
    except urllib.error.HTTPError as error:
        return error.code, error.read(), error.headers.get("Content-Type", "")


def get_json(base_url: str, path: str, method: str = "GET", expected_status: int = 200) -> dict:
    status, body, _ = request(base_url, path, method)
    if status != expected_status:
        raise SmokeFailure(f"{method} {path} returned {status}, expected {expected_status}")
    return json.loads(body)


def wait_for_health(base_url: str, timeout_seconds: float) -> dict:
    deadline = time.monotonic() + timeout_seconds
    while True:
        try:
            return get_json(base_url, "/api/v1/health")
        except (SmokeFailure, OSError, ValueError) as error:
            if time.monotonic() >= deadline:
                raise SmokeFailure(f"health check never succeeded: {error}") from error
            time.sleep(2)


def require(condition: bool, message: str) -> None:
    if not condition:
        raise SmokeFailure(message)


def run(base_url: str, wait_seconds: float, check_frontend: bool) -> None:
    started = time.monotonic()
    health = wait_for_health(base_url, wait_seconds)
    print(
        f"ok  health         ready after {time.monotonic() - started:.1f}s, "
        f"model {health['model_version']}"
    )

    model = get_json(base_url, "/api/v1/model")
    require(
        model["metadata"]["model_version"] == health["model_version"],
        "model version mismatch",
    )
    require("average_precision" in model["metrics"], "metrics lack average_precision")
    print(f"ok  model          stub={model['metadata']['is_stub']}")

    batch = get_json(base_url, "/api/v1/batches/demo", method="POST", expected_status=201)
    batch_id = batch["batch_id"]
    require(batch["row_count"] > 0, "demo batch is empty")
    print(f"ok  demo batch     {batch['row_count']} rows")

    summary = get_json(base_url, f"/api/v1/batches/{batch_id}/summary")
    require(summary["transaction_count"] == batch["row_count"], "summary row count mismatch")
    print(f"ok  summary        {summary['flagged_count']} flagged")

    queue = get_json(base_url, f"/api/v1/batches/{batch_id}/queue?page_size=5")
    require(queue["total"] == summary["flagged_count"], "queue total differs from summary")
    losses = [item["expected_loss"] for item in queue["items"]]
    require(losses == sorted(losses, reverse=True), "queue is not sorted by expected loss")
    print(f"ok  queue          {queue['total']} flagged")

    status, body, _ = request(base_url, f"/api/v1/batches/{batch_id}/export")
    require(status == 200 and body.startswith(b"row_id,"), "export is not the contract CSV")
    print("ok  export")

    status, body, content_type = request(base_url, "/api/v1/unknown")
    require(
        status == 404 and "json" in content_type,
        "unknown API path must return JSON 404",
    )
    print("ok  unknown path   json 404")

    if check_frontend:
        for path in ("/", "/model"):
            status, body, content_type = request(base_url, path)
            require(
                status == 200 and "html" in content_type,
                f"{path} did not serve the app",
            )
        print("ok  frontend       / and /model serve index.html")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base_url")
    parser.add_argument("--frontend", action="store_true", help="also check the SPA is served")
    parser.add_argument("--wait", type=float, default=60, help="seconds to wait for startup")
    args = parser.parse_args()
    try:
        run(args.base_url.rstrip("/"), args.wait, args.frontend)
    except SmokeFailure as failure:
        print(f"FAIL {failure}", file=sys.stderr)
        return 1
    print("smoke test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
