import type { BatchCreated } from '../api/types';

const STORAGE_PREFIX = 'fraudlens:batch:';

export function saveBatchMeta(batch: BatchCreated): void {
  try {
    sessionStorage.setItem(
      `${STORAGE_PREFIX}${batch.batch_id}`,
      JSON.stringify(batch),
    );
  } catch {
    // Ignore storage quota or restricted-mode errors.
  }
}

export function loadBatchMeta(batchId: string): BatchCreated | null {
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${batchId}`);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as BatchCreated;
  } catch {
    return null;
  }
}
