import logging
from dataclasses import dataclass
from datetime import timedelta

from fraudlens_ml.artifacts import DEMO_BATCH_FILE, load_model_card
from fraudlens_ml.inference import FraudModel

from fraudlens_api.schemas import ModelCard
from fraudlens_api.services.batch_service import BatchService
from fraudlens_api.services.batch_store import BatchStore
from fraudlens_api.services.csv_validator import UploadLimits
from fraudlens_api.services.scoring import ScoringService
from fraudlens_api.settings import Settings

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Services:
    model_card: ModelCard
    model_version: str
    model_is_stub: bool
    batches: BatchService
    scoring: ScoringService
    demo_csv: bytes


def build_services(settings: Settings) -> Services:
    artifact_dir = settings.artifact_dir
    model = FraudModel.load(artifact_dir)
    card = ModelCard.model_validate(load_model_card(artifact_dir))
    model_version = str(card.metadata["model_version"])
    demo_csv = (artifact_dir / DEMO_BATCH_FILE).read_bytes()
    store = BatchStore(settings.max_batches, timedelta(minutes=settings.batch_ttl_minutes))
    limits = UploadLimits(settings.max_upload_bytes, settings.max_rows)
    logger.info("model_loaded version=%s artifact_dir=%s", model_version, artifact_dir)
    return Services(
        model_card=card,
        model_version=model_version,
        model_is_stub=bool(card.metadata["is_stub"]),
        batches=BatchService(model, model_version, store, limits, demo_csv),
        scoring=ScoringService(model, model_version),
        demo_csv=demo_csv,
    )
