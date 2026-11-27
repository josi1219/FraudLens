import json
from dataclasses import asdict
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from fraudlens_ml.modeling import TrainedModel
from fraudlens_ml.report import ModelMetadata, ModelMetrics

MODEL_FILE = "model.joblib"
METADATA_FILE = "metadata.json"
METRICS_FILE = "metrics.json"
DEMO_BATCH_FILE = "demo_batch.csv"
REQUIRED_FILES = (MODEL_FILE, METADATA_FILE, METRICS_FILE, DEMO_BATCH_FILE)


class ArtifactError(Exception):
    pass


def require_artifact_files(artifact_dir: Path) -> None:
    missing = [name for name in REQUIRED_FILES if not (artifact_dir / name).is_file()]
    if missing:
        raise ArtifactError(f"{artifact_dir} is missing artifact files: {', '.join(missing)}")


def read_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as handle:
        content: dict[str, Any] = json.load(handle)
    return content


def load_model_card(artifact_dir: Path) -> dict[str, Any]:
    require_artifact_files(artifact_dir)
    return {
        "metadata": read_json(artifact_dir / METADATA_FILE),
        "metrics": read_json(artifact_dir / METRICS_FILE),
    }


def write_artifacts(
    artifact_dir: Path,
    model: TrainedModel,
    metadata: ModelMetadata,
    metrics: ModelMetrics,
    demo_batch: pd.DataFrame,
) -> None:
    artifact_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {"booster": model.booster, "calibrator": model.calibrator},
        artifact_dir / MODEL_FILE,
        compress=3,
    )
    _write_json(artifact_dir / METADATA_FILE, asdict(metadata))
    _write_json(artifact_dir / METRICS_FILE, asdict(metrics))
    demo_batch.to_csv(artifact_dir / DEMO_BATCH_FILE, index=False, float_format="%.8g")


def _write_json(path: Path, content: dict[str, Any]) -> None:
    path.write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8")
