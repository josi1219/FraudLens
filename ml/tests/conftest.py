from pathlib import Path

import pytest

from fraudlens_ml.artifacts import REQUIRED_FILES
from fraudlens_ml.stub import build_stub_artifacts


@pytest.fixture(scope="session")
def stub_artifact_dir(tmp_path_factory: pytest.TempPathFactory) -> Path:
    artifact_dir = tmp_path_factory.mktemp("stub-artifacts")
    build_stub_artifacts(artifact_dir)
    assert all((artifact_dir / name).is_file() for name in REQUIRED_FILES)
    return artifact_dir
