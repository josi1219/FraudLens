import { AlertCircle } from 'lucide-react';
import { ApiError } from '../../api/errors';
import type { ErrorCode, ErrorDetail } from '../../api/types';

interface UploadErrorAlertProps {
  error: Error;
}

const ERROR_TITLES: Record<ErrorCode, string> = {
  invalid_file: 'Unreadable CSV file',
  empty_file: 'Empty CSV file',
  missing_columns: 'Missing required columns',
  invalid_values: 'Invalid cell values',
  file_too_large: 'File exceeds size limit',
  too_many_rows: 'Too many transactions',
  batch_not_found: 'Batch not found',
  not_found: 'Endpoint not found',
  validation_error: 'Validation error',
  internal_error: 'Server error',
};

function formatDetailLocation(detail: ErrorDetail): string {
  const parts: string[] = [];
  if (detail.row !== undefined) {
    parts.push(`Row ${detail.row}`);
  }
  if (detail.column) {
    parts.push(detail.column);
  }
  return parts.join(' · ');
}

export function UploadErrorAlert({ error }: UploadErrorAlertProps) {
  const isApi = error instanceof ApiError;
  const title = isApi ? ERROR_TITLES[error.code] : 'Upload failed';
  const code = isApi ? error.code : null;
  const details = isApi ? error.details : [];

  return (
    <div
      role="alert"
      data-testid="upload-error"
      className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{title}</p>
            {code ? (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-rose-800">
                {code}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-rose-900">{error.message}</p>

          {details.length > 0 ? (
            <ul className="mt-2.5 space-y-1 border-t border-rose-200/80 pt-2.5 text-xs">
              {details.map((detail, index) => {
                const location = formatDetailLocation(detail);
                return (
                  <li
                    key={`${location}-${index}`}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    {location ? (
                      <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono font-medium text-rose-900 ring-1 ring-rose-200">
                        {location}
                      </span>
                    ) : null}
                    <span className="text-rose-900">{detail.message}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
