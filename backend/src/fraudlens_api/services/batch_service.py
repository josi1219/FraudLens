import logging
from datetime import datetime

import numpy as np
from fraudlens_ml.inference import FraudModel
from fraudlens_ml.inference import Reason as ModelReason
from fraudlens_ml.rounding import round_money, round_probability

from fraudlens_api.schemas import BatchCreated, BatchSummary, QueueItem, QueuePage
from fraudlens_api.services.batch_store import BatchStore, StoredBatch
from fraudlens_api.services.csv_validator import UploadLimits, parse_batch_csv
from fraudlens_api.services.export import EXPORT_REASON_COUNT, build_export_csv
from fraudlens_api.services.reasons import to_reason_schemas
from fraudlens_api.services.review_queue import (
    SortBy,
    SortOrder,
    flag_rows,
    order_flagged_positions,
    summarize,
)

DEMO_FILENAME = "demo_batch.csv"
QUEUE_REASON_COUNT = 5

logger = logging.getLogger(__name__)


def format_timestamp(moment: datetime) -> str:
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


class BatchService:
    def __init__(
        self,
        model: FraudModel,
        model_version: str,
        store: BatchStore,
        limits: UploadLimits,
        demo_csv: bytes,
    ) -> None:
        self._model = model
        self._model_version = model_version
        self._store = store
        self._limits = limits
        self._demo_csv = demo_csv

    @property
    def max_upload_bytes(self) -> int:
        return self._limits.max_bytes

    def create_from_csv(self, filename: str, content: bytes) -> BatchCreated:
        parsed = parse_batch_csv(content, self._limits)
        probabilities = self._model.predict(parsed.inputs, top_k=0).probabilities
        batch = self._store.add(filename, parsed.inputs, probabilities, parsed.labels)
        logger.info(
            "batch_created batch_id=%s rows=%d has_labels=%s",
            batch.batch_id,
            batch.row_count,
            batch.labels is not None,
        )
        return self._describe(batch)

    def create_demo(self) -> BatchCreated:
        return self.create_from_csv(DEMO_FILENAME, self._demo_csv)

    def summary(self, batch_id: str, review_cost: float) -> BatchSummary:
        return summarize(self._store.get(batch_id), review_cost)

    def queue(
        self,
        batch_id: str,
        review_cost: float,
        page: int,
        page_size: int,
        sort_by: SortBy,
        order: SortOrder,
    ) -> QueuePage:
        batch = self._store.get(batch_id)
        flagged = flag_rows(batch, review_cost)
        positions = order_flagged_positions(batch, flagged, sort_by, order)
        page_positions = positions[(page - 1) * page_size : page * page_size]
        reasons = self._explain(batch, page_positions, QUEUE_REASON_COUNT)
        items = [
            self._queue_item(batch, flagged.expected_losses, position, row_reasons)
            for position, row_reasons in zip(page_positions, reasons, strict=True)
        ]
        return QueuePage(
            batch_id=batch_id,
            review_cost=review_cost,
            total=len(positions),
            page=page,
            page_size=page_size,
            items=items,
        )

    def export(self, batch_id: str, review_cost: float) -> str:
        batch = self._store.get(batch_id)
        flagged = flag_rows(batch, review_cost)
        positions = order_flagged_positions(batch, flagged, "expected_loss", "desc")
        reasons = self._explain(batch, positions, EXPORT_REASON_COUNT)
        return build_export_csv(batch, positions, flagged.expected_losses, reasons)

    def _describe(self, batch: StoredBatch) -> BatchCreated:
        return BatchCreated(
            batch_id=batch.batch_id,
            filename=batch.filename,
            row_count=batch.row_count,
            has_labels=batch.labels is not None,
            model_version=self._model_version,
            created_at=format_timestamp(batch.created_at),
            expires_at=format_timestamp(batch.expires_at),
        )

    def _explain(
        self, batch: StoredBatch, positions: np.ndarray, top_k: int
    ) -> list[list[ModelReason]]:
        if len(positions) == 0:
            return []
        return self._model.predict(batch.inputs.iloc[positions], top_k=top_k).reasons

    @staticmethod
    def _queue_item(
        batch: StoredBatch,
        expected_losses: np.ndarray,
        position: int,
        reasons: list[ModelReason],
    ) -> QueueItem:
        return QueueItem(
            row_id=int(position) + 1,
            time=float(batch.times[position]),
            amount=round_money(batch.amounts[position]),
            fraud_probability=round_probability(batch.probabilities[position]),
            expected_loss=round_money(expected_losses[position]),
            top_reasons=to_reason_schemas(reasons),
            actual_class=None if batch.labels is None else int(batch.labels[position]),
        )
