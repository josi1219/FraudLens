import secrets
import threading
from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd

from fraudlens_api.errors import batch_not_found


@dataclass(frozen=True)
class StoredBatch:
    batch_id: str
    filename: str
    created_at: datetime
    expires_at: datetime
    inputs: pd.DataFrame
    probabilities: np.ndarray
    labels: np.ndarray | None

    @property
    def row_count(self) -> int:
        return len(self.inputs)

    @property
    def amounts(self) -> np.ndarray:
        return self.inputs["Amount"].to_numpy()

    @property
    def times(self) -> np.ndarray:
        return self.inputs["Time"].to_numpy()


def utc_now() -> datetime:
    return datetime.now(UTC)


class BatchStore:
    def __init__(
        self, max_batches: int, ttl: timedelta, clock: Callable[[], datetime] = utc_now
    ) -> None:
        self._max_batches = max_batches
        self._ttl = ttl
        self._clock = clock
        self._batches: OrderedDict[str, StoredBatch] = OrderedDict()
        self._lock = threading.Lock()

    def add(
        self,
        filename: str,
        inputs: pd.DataFrame,
        probabilities: np.ndarray,
        labels: np.ndarray | None,
    ) -> StoredBatch:
        now = self._clock()
        batch = StoredBatch(
            batch_id=secrets.token_urlsafe(9),
            filename=filename,
            created_at=now,
            expires_at=now + self._ttl,
            inputs=inputs,
            probabilities=probabilities,
            labels=labels,
        )
        with self._lock:
            self._drop_expired(now)
            self._batches[batch.batch_id] = batch
            while len(self._batches) > self._max_batches:
                self._batches.popitem(last=False)
        return batch

    def get(self, batch_id: str) -> StoredBatch:
        with self._lock:
            self._drop_expired(self._clock())
            batch = self._batches.get(batch_id)
        if batch is None:
            raise batch_not_found(batch_id)
        return batch

    def _drop_expired(self, now: datetime) -> None:
        expired = [key for key, batch in self._batches.items() if batch.expires_at <= now]
        for key in expired:
            del self._batches[key]
