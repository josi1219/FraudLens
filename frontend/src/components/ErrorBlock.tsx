import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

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
      className="rounded-lg border border-rose-200 bg-white p-5 shadow-none"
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
