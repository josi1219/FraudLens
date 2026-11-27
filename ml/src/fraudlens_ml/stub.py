import argparse
import logging
from pathlib import Path

import numpy as np
import pandas as pd

from fraudlens_ml.artifacts import write_artifacts
from fraudlens_ml.pipeline import PipelineSettings, build_artifacts
from fraudlens_ml.schema import INPUT_COLUMNS, LABEL_COLUMN

DEFAULT_ARTIFACT_DIR = Path("ml/artifacts/current")
STUB_VERSION = "0.0.0-stub"
STUB_ROWS = 30_000
STUB_DEMO_ROWS = 2_000
STUB_LIMITATIONS = [
    "Synthetic placeholder artifacts. The model is trained on randomly generated data.",
    "Numbers shown for a stub model carry no information about real fraud detection.",
]


def generate_synthetic_transactions(rows: int, seed: int) -> pd.DataFrame:
    generator = np.random.default_rng(seed)
    frame = pd.DataFrame(
        generator.normal(size=(rows, 28)), columns=INPUT_COLUMNS[1:29], dtype="float64"
    )
    frame.insert(0, "Time", np.sort(generator.uniform(0, 172_792, rows)).round(0))
    frame["Amount"] = generator.lognormal(mean=3.5, sigma=1.3, size=rows).round(2)
    fraud_logit = -4.5 - 1.6 * frame["V14"] + 1.2 * frame["V4"] - 1.0 * frame["V12"]
    fraud_probability = 1 / (1 + np.exp(-fraud_logit))
    frame[LABEL_COLUMN] = (generator.uniform(size=rows) < fraud_probability).astype(int)
    return frame


def build_stub_artifacts(artifact_dir: Path, seed: int = 42) -> None:
    transactions = generate_synthetic_transactions(STUB_ROWS, seed)
    settings = PipelineSettings(
        model_version=STUB_VERSION,
        is_stub=True,
        dataset_name="Synthetic transactions (stub)",
        source_url="https://github.com/",
        data_sha256="0" * 64,
        limitations=STUB_LIMITATIONS,
        demo_rows=STUB_DEMO_ROWS,
        seed=seed,
    )
    built = build_artifacts(transactions, settings)
    write_artifacts(artifact_dir, built.model, built.metadata, built.metrics, built.demo_batch)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    parser = argparse.ArgumentParser(description="Write synthetic stub model artifacts.")
    parser.add_argument("--output", type=Path, default=DEFAULT_ARTIFACT_DIR)
    parser.add_argument("--seed", type=int, default=42)
    arguments = parser.parse_args()
    build_stub_artifacts(arguments.output, arguments.seed)
    print(f"Stub artifacts written to {arguments.output}")


if __name__ == "__main__":
    main()
