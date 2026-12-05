import type { ErrorCode, ErrorDetail, ErrorResponse } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: ErrorDetail[];

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isErrorDetail(value: unknown): value is ErrorDetail {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value['message'] === 'string';
}

const VALID_ERROR_CODES: ReadonlySet<string> = new Set<ErrorCode>([
  'invalid_file',
  'empty_file',
  'missing_columns',
  'invalid_values',
  'file_too_large',
  'too_many_rows',
  'batch_not_found',
  'not_found',
  'validation_error',
  'internal_error',
]);

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && VALID_ERROR_CODES.has(value);
}

export function extractErrorResponse(body: unknown): ErrorResponse | null {
  if (!isRecord(body) || !isRecord(body['error'])) {
    return null;
  }
  const err = body['error'];
  if (!isErrorCode(err['code']) || typeof err['message'] !== 'string') {
    return null;
  }
  const rawDetails = Array.isArray(err['details'])
    ? err['details'].filter(isErrorDetail)
    : [];
  return {
    error: {
      code: err['code'],
      message: err['message'],
      details: rawDetails.length > 0 ? rawDetails : undefined,
    },
  };
}

export function toApiError(
  status: number,
  body: unknown,
  fallbackMessage?: string,
): ApiError {
  const parsed = extractErrorResponse(body);
  if (parsed) {
    return new ApiError(
      status,
      parsed.error.code,
      parsed.error.message,
      parsed.error.details ?? [],
    );
  }
  return new ApiError(
    status,
    status === 404 ? 'batch_not_found' : 'internal_error',
    fallbackMessage ?? `Request failed with status ${status}.`,
  );
}

export async function parseErrorFromResponse(
  response: Response,
): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return toApiError(response.status, body, response.statusText || undefined);
}
