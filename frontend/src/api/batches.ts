import { apiClient } from './client';
import { parseErrorFromResponse, toApiError } from './errors';
import type {
  BatchCreated,
  BatchSummary,
  QueuePage,
  QueueSortBy,
  SortOrder,
} from './types';
import { trackedFetch } from './wakeTracker';

export const DEMO_SAMPLE_CSV_URL = '/api/v1/demo/sample.csv';
export const API_DOCS_URL = '/api/docs';

export interface FetchQueueParams {
  batchId: string;
  reviewCost: number;
  page: number;
  pageSize: number;
  sortBy: QueueSortBy;
  order: SortOrder;
}

export async function createDemoBatch(): Promise<BatchCreated> {
  const { data, error, response } = await apiClient.POST(
    '/api/v1/batches/demo',
  );
  const status = response.status;
  if (error || !data) {
    throw toApiError(status, error, 'Unable to load demo batch.');
  }
  return data;
}

export async function uploadBatchCsv(file: File): Promise<BatchCreated> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await trackedFetch('/api/v1/batches', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw await parseErrorFromResponse(response);
  }

  return (await response.json()) as BatchCreated;
}

export async function fetchBatchSummary(
  batchId: string,
  reviewCost: number,
): Promise<BatchSummary> {
  const { data, error, response } = await apiClient.GET(
    '/api/v1/batches/{batch_id}/summary',
    {
      params: {
        path: { batch_id: batchId },
        query: { review_cost: reviewCost },
      },
    },
  );
  if (error || !data) {
    throw toApiError(response.status, error, 'Unable to load batch summary.');
  }
  return data;
}

export async function fetchBatchQueue(
  params: FetchQueueParams,
): Promise<QueuePage> {
  const { data, error, response } = await apiClient.GET(
    '/api/v1/batches/{batch_id}/queue',
    {
      params: {
        path: { batch_id: params.batchId },
        query: {
          review_cost: params.reviewCost,
          page: params.page,
          page_size: params.pageSize,
          sort_by: params.sortBy,
          order: params.order,
        },
      },
    },
  );
  if (error || !data) {
    throw toApiError(response.status, error, 'Unable to load flagged queue.');
  }
  return data;
}

function extractFilename(
  contentDisposition: string | null,
  fallback: string,
): string {
  if (!contentDisposition) {
    return fallback;
  }
  const match = /filename="?([^";\n]+)"?/i.exec(contentDisposition);
  return match?.[1]?.trim() || fallback;
}

export async function exportBatchCsv(
  batchId: string,
  reviewCost: number,
): Promise<{ blob: Blob; filename: string }> {
  const query = new URLSearchParams({ review_cost: String(reviewCost) });
  const response = await trackedFetch(
    `/api/v1/batches/${encodeURIComponent(batchId)}/export?${query.toString()}`,
  );
  if (!response.ok) {
    throw await parseErrorFromResponse(response);
  }
  const blob = await response.blob();
  const filename = extractFilename(
    response.headers.get('Content-Disposition'),
    'flagged_transactions.csv',
  );
  return { blob, filename };
}

export async function fetchDemoSampleCsv(): Promise<{
  blob: Blob;
  filename: string;
}> {
  const response = await trackedFetch(DEMO_SAMPLE_CSV_URL);
  if (!response.ok) {
    throw await parseErrorFromResponse(response);
  }
  const blob = await response.blob();
  return { blob, filename: 'demo_batch.csv' };
}
