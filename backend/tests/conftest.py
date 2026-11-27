from collections.abc import Callable, Iterator
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from fraudlens_ml.artifacts import DEMO_BATCH_FILE
from fraudlens_ml.stub import build_stub_artifacts

from fraudlens_api.app import create_app
from fraudlens_api.settings import Settings

REPO_ROOT = Path(__file__).resolve().parents[2]
FIXTURES_DIR = REPO_ROOT / "plan" / "contracts" / "fixtures"

ClientFactory = Callable[..., TestClient]


@pytest.fixture(scope="session")
def artifact_dir(tmp_path_factory: pytest.TempPathFactory) -> Path:
    directory = tmp_path_factory.mktemp("stub-artifacts")
    build_stub_artifacts(directory)
    return directory


@pytest.fixture(scope="session")
def demo_frame(artifact_dir: Path) -> pd.DataFrame:
    return pd.read_csv(artifact_dir / DEMO_BATCH_FILE)


@pytest.fixture
def make_client(artifact_dir: Path) -> Iterator[ClientFactory]:
    clients: list[TestClient] = []

    def build(**overrides: object) -> TestClient:
        settings = Settings(artifact_dir=artifact_dir, **overrides)  # type: ignore[arg-type]
        client = TestClient(create_app(settings), raise_server_exceptions=False)
        client.__enter__()
        clients.append(client)
        return client

    yield build
    for client in clients:
        client.__exit__(None, None, None)


@pytest.fixture
def client(make_client: ClientFactory) -> TestClient:
    return make_client()
