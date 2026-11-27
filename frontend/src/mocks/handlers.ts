import { HttpResponse, http } from 'msw';
import type {
  BatchCreated,
  ErrorResponse,
  Health,
  ModelCard,
  QueuePage,
  QueueSortBy,
  SortOrder,
} from '../api/types';
import { MAX_UPLOAD_MB, REQUIRED_COLUMNS } from '../lib/constants';
import batchCreatedFixture from './fixtures/batch-created.json';
import errorInvalidValuesFixture from './fixtures/error-invalid-values.json';
import healthFixture from './fixtures/health.json';
import modelCardFixture from './fixtures/model-card.json';
import {
  MOCK_QUEUE_ITEMS,
  buildExportCsv,
  buildMockSummary,
  buildSampleDemoCsv,
  sortQueueItems,
} from './mockBatchData';

const VALID_SORT_BY: ReadonlySet<string> = new Set<QueueSortBy>([
  'expected_loss',
  'fraud_probability',
  'amount',
  'time',
  'row_id',
]);

function parseReviewCost(url: URL): number | null {
  const raw = url.searchParams.get('review_cost');
  if (raw === null) {
    return 5;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0.5 || value > 500) {
    return null;
  }
  return value;
}

function isUnknownBatch(batchId: string): boolean {
  return batchId === 'expired' || batchId.startsWith('missing');
}

function makeBatchNotFoundError(): ErrorResponse {
  return {
    error: {
      code: 'batch_not_found',
      message: 'Batch does not exist or has expired.',
    },
  };
}

function makeValidationError(message: string): ErrorResponse {
  return {
    error: {
      code: 'validation_error',
      message,
    },
  };
}

interface ParsedMultipartFile {
  filename: string;
  size: number;
  content: string;
}

async function extractUploadedCsv(
  request: Request,
): Promise<ParsedMultipartFile | null> {
  const cloned = request.clone();
  try {
    const formData = await request.formData();
    const uploaded = formData.get('file');
    if (!uploaded || typeof uploaded === 'string') {
      return null;
    }
    const filename =
      'name' in uploaded && typeof uploaded.name === 'string'
        ? uploaded.name
        : 'uploaded.csv';
    const content =
      typeof uploaded.text === 'function' ? await uploaded.text() : '';
    return { filename, size: uploaded.size, content };
  } catch {
    const raw = await cloned.text();
    const match =
      /name="file";\s*filename="([^"]*)"[\s\S]*?\r?\n\r?\n([\s\S]*?)\r?\n--/.exec(
        raw,
      );
    if (!match) {
      return null;
    }
    const content = match[2] ?? '';
    return {
      filename: match[1] || 'uploaded.csv',
      size: new TextEncoder().encode(content).byteLength,
      content,
    };
  }
}

export const handlers = [
  http.get('/api/v1/health', () => {
    return HttpResponse.json(healthFixture as Health);
  }),

  http.get('/api/v1/model', () => {
    return HttpResponse.json(modelCardFixture as ModelCard);
  }),

  http.post('/api/v1/batches/demo', () => {
    return HttpResponse.json(batchCreatedFixture as BatchCreated, {
      status: 201,
    });
  }),

  http.post('/api/v1/batches', async ({ request }) => {
    const uploaded = await extractUploadedCsv(request);
    if (!uploaded) {
      const errorBody: ErrorResponse = {
        error: {
          code: 'invalid_file',
          message: 'Uploaded payload must include a CSV file.',
        },
      };
      return HttpResponse.json(errorBody, { status: 400 });
    }

    if (uploaded.size > MAX_UPLOAD_MB * 1024 * 1024) {
      const errorBody: ErrorResponse = {
        error: {
          code: 'file_too_large',
          message: `File exceeds the ${MAX_UPLOAD_MB} MB upload limit.`,
        },
      };
      return HttpResponse.json(errorBody, { status: 413 });
    }

    const { filename, content } = uploaded;
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length < 2) {
      const errorBody: ErrorResponse = {
        error: {
          code: 'empty_file',
          message: 'The uploaded CSV file contains no data rows.',
        },
      };
      return HttpResponse.json(errorBody, { status: 400 });
    }

    const headerColumns = (lines[0] ?? '').split(',').map((col) => col.trim());
    const missing = REQUIRED_COLUMNS.filter(
      (col) => !headerColumns.includes(col),
    );
    if (missing.length > 0) {
      const errorBody: ErrorResponse = {
        error: {
          code: 'missing_columns',
          message: `The file is missing ${missing.length} required columns.`,
          details: missing.slice(0, 20).map((col) => ({
            column: col,
            message: 'Required column is missing.',
          })),
        },
      };
      return HttpResponse.json(errorBody, { status: 400 });
    }

    if (filename.includes('invalid-values')) {
      return HttpResponse.json(errorInvalidValuesFixture as ErrorResponse, {
        status: 400,
      });
    }

    const base = batchCreatedFixture as BatchCreated;
    const response: BatchCreated = {
      ...base,
      batch_id: 'mock-uploaded-batch',
      filename,
      row_count: lines.length - 1,
      has_labels: headerColumns.includes('Class'),
    };
    return HttpResponse.json(response, { status: 201 });
  }),

  http.get('/api/v1/batches/:batchId/summary', ({ params, request }) => {
    const batchId = String(params['batchId'] ?? '');
    if (isUnknownBatch(batchId)) {
      return HttpResponse.json(makeBatchNotFoundError(), { status: 404 });
    }
    const url = new URL(request.url);
    const reviewCost = parseReviewCost(url);
    if (reviewCost === null) {
      return HttpResponse.json(
        makeValidationError('review_cost must be between 0.5 and 500.'),
        {
          status: 422,
        },
      );
    }
    return HttpResponse.json(buildMockSummary(batchId, reviewCost));
  }),

  http.get('/api/v1/batches/:batchId/queue', ({ params, request }) => {
    const batchId = String(params['batchId'] ?? '');
    if (isUnknownBatch(batchId)) {
      return HttpResponse.json(makeBatchNotFoundError(), { status: 404 });
    }
    const url = new URL(request.url);
    const reviewCost = parseReviewCost(url);
    if (reviewCost === null) {
      return HttpResponse.json(
        makeValidationError('review_cost must be between 0.5 and 500.'),
        {
          status: 422,
        },
      );
    }

    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get('page_size') ?? '25')),
    );
    const rawSortBy = url.searchParams.get('sort_by') ?? 'expected_loss';
    const sortBy: QueueSortBy = VALID_SORT_BY.has(rawSortBy)
      ? (rawSortBy as QueueSortBy)
      : 'expected_loss';
    const order: SortOrder =
      url.searchParams.get('order') === 'asc' ? 'asc' : 'desc';

    const flagged = MOCK_QUEUE_ITEMS.filter(
      (item) => item.expected_loss >= reviewCost,
    );
    const sorted = sortQueueItems(flagged, sortBy, order);
    const start = (page - 1) * pageSize;
    const pagedItems = sorted.slice(start, start + pageSize);

    const payload: QueuePage = {
      batch_id: batchId,
      review_cost: reviewCost,
      total: sorted.length,
      page,
      page_size: pageSize,
      items: pagedItems,
    };
    return HttpResponse.json(payload);
  }),

  http.get('/api/v1/batches/:batchId/export', ({ params, request }) => {
    const batchId = String(params['batchId'] ?? '');
    if (isUnknownBatch(batchId)) {
      return HttpResponse.json(makeBatchNotFoundError(), { status: 404 });
    }
    const url = new URL(request.url);
    const reviewCost = parseReviewCost(url);
    if (reviewCost === null) {
      return HttpResponse.json(
        makeValidationError('review_cost must be between 0.5 and 500.'),
        {
          status: 422,
        },
      );
    }
    const flagged = sortQueueItems(
      MOCK_QUEUE_ITEMS.filter((item) => item.expected_loss >= reviewCost),
      'expected_loss',
      'desc',
    );
    return new HttpResponse(buildExportCsv(flagged), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="flagged_transactions.csv"',
      },
    });
  }),

  http.get('/api/v1/demo/sample.csv', () => {
    return new HttpResponse(buildSampleDemoCsv(), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="demo_batch.csv"',
      },
    });
  }),
];
