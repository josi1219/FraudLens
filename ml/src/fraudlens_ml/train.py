import argparse
import logging
import urllib.request
from pathlib import Path

from fraudlens_ml.artifacts import write_artifacts
from fraudlens_ml.data import file_sha256, load_transactions
from fraudlens_ml.pipeline import PipelineSettings, build_artifacts

OPENML_PARQUET_URL = "https://data.openml.org/datasets/0000/1597/dataset_1597.pq"
DATASET_PAGE_URL = "https://www.openml.org/d/1597"
DEFAULT_DATA_PATHS = [Path("data/raw/creditcard.csv"), Path("data/raw/creditcard.parquet")]
DEFAULT_ARTIFACT_DIR = Path("ml/artifacts/current")
DEMO_ROWS = 10_000
LIMITATIONS = [
    "V1 to V28 are anonymised PCA components, so explanations name components, not concepts.",
    "Two days of 2013 European card data with few frauds. Metrics carry wide uncertainty.",
    "The train share was picked from 60% to 70% so validation and test each hold 60 or more frauds.",
    "Cost savings use a single review cost per transaction and ignore customer friction.",
    "No drift handling or retraining. This is a demonstration, not a production system.",
    "The demo batch is the first 10,000 rows of the chronological test split, kept in time order.",
]

logger = logging.getLogger(__name__)


def resolve_dataset(explicit_path: Path | None) -> Path:
    if explicit_path is not None:
        return explicit_path
    existing = next((path for path in DEFAULT_DATA_PATHS if path.is_file()), None)
    if existing is not None:
        return existing
    destination = DEFAULT_DATA_PATHS[1]
    destination.parent.mkdir(parents=True, exist_ok=True)
    logger.info("downloading dataset url=%s", OPENML_PARQUET_URL)
    urllib.request.urlretrieve(OPENML_PARQUET_URL, destination)
    return destination


def train(data_path: Path, artifact_dir: Path, model_version: str, seed: int) -> None:
    transactions = load_transactions(data_path)
    settings = PipelineSettings(
        model_version=model_version,
        is_stub=False,
        dataset_name="Credit Card Fraud Detection (Worldline and ULB)",
        source_url=DATASET_PAGE_URL,
        data_sha256=file_sha256(data_path),
        limitations=LIMITATIONS,
        demo_rows=DEMO_ROWS,
        seed=seed,
    )
    built = build_artifacts(transactions, settings)
    write_artifacts(artifact_dir, built.model, built.metadata, built.metrics, built.demo_batch)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    parser = argparse.ArgumentParser(description="Train the FraudLens model and write artifacts.")
    parser.add_argument("--data", type=Path, default=None)
    parser.add_argument("--output", type=Path, default=DEFAULT_ARTIFACT_DIR)
    parser.add_argument("--model-version", default="1.0.0")
    parser.add_argument("--seed", type=int, default=42)
    arguments = parser.parse_args()
    train(
        resolve_dataset(arguments.data), arguments.output, arguments.model_version, arguments.seed
    )
    print(f"Artifacts written to {arguments.output}")


if __name__ == "__main__":
    main()
