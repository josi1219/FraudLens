import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

interface LoadingBlockProps {
  label: string;
  isWaking?: boolean;
  rows?: number;
}

export function LoadingBlock({
  label,
  isWaking = false,
  rows = 3,
}: LoadingBlockProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
      </div>
      {isWaking ? (
        <p className="mt-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900">
          Waking up the server, free hosting sleeps when idle.
        </p>
      ) : null}
      <div className="mt-4 space-y-2.5" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-4 animate-pulse rounded bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

interface ErrorBlockProps {
  title: string;
  message: string;
  action?: ReactNode;
  testId?: string;
}

export function ErrorBlock({
  title,
  message,
  action,
  testId,
}: ErrorBlockProps) {
  return (
    <div
      role="alert"
      data-testid={testId}
      className="rounded-xl border border-rose-200 bg-white p-6 shadow-2xs"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{message}</p>
          {action ? <div className="mt-4">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}
