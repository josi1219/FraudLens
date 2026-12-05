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
      className="rounded-lg border border-slate-200 bg-white p-5 shadow-none"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
      </div>
      {isWaking ? (
        <p className="mt-2 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-900">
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
