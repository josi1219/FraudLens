from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd
import pytest

from fraudlens_api.errors import ApiError
from fraudlens_api.services.batch_store import BatchStore

START = datetime(2026, 1, 1, tzinfo=UTC)


class FakeClock:
    def __init__(self) -> None:
        self.now = START

    def __call__(self) -> datetime:
        return self.now


def add_batch(store: BatchStore, name: str = "file.csv") -> str:
    inputs = pd.DataFrame({"Time": [0.0], "Amount": [1.0]})
    return store.add(name, inputs, np.array([0.5]), None).batch_id


def test_added_batch_can_be_fetched_with_expiry() -> None:
    clock = FakeClock()
    store = BatchStore(max_batches=3, ttl=timedelta(minutes=60), clock=clock)

    batch_id = add_batch(store)
    batch = store.get(batch_id)

    assert batch.created_at == START
    assert batch.expires_at == START + timedelta(minutes=60)
    assert batch.row_count == 1


def test_batch_expires_at_its_deadline() -> None:
    clock = FakeClock()
    store = BatchStore(max_batches=3, ttl=timedelta(minutes=60), clock=clock)
    batch_id = add_batch(store)

    clock.now = START + timedelta(minutes=59, seconds=59)
    store.get(batch_id)
    clock.now = START + timedelta(minutes=60)

    with pytest.raises(ApiError) as caught:
        store.get(batch_id)
    assert caught.value.code == "batch_not_found"
    assert caught.value.status_code == 404


def test_oldest_batch_is_evicted_when_full() -> None:
    store = BatchStore(max_batches=2, ttl=timedelta(minutes=60), clock=FakeClock())

    first, second, third = (add_batch(store) for _ in range(3))

    with pytest.raises(ApiError):
        store.get(first)
    store.get(second)
    store.get(third)


def test_batch_ids_are_unique_and_unguessable() -> None:
    store = BatchStore(max_batches=50, ttl=timedelta(minutes=60), clock=FakeClock())

    ids = {add_batch(store) for _ in range(50)}

    assert len(ids) == 50
    assert all(len(batch_id) >= 12 for batch_id in ids)
