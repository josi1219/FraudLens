type MetricTone = 'neutral' | 'positive' | 'negative' | 'accent';

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: MetricTone;
  testId?: string;
}

const VALUE_TONE_CLASSES: Record<MetricTone, string> = {
  neutral: 'text-slate-900',
  positive: 'text-emerald-700',
  negative: 'text-rose-700',
  accent: 'text-indigo-700',
};

export function MetricCard({
  label,
  value,
  sublabel,
  tone = 'neutral',
  testId,
}: MetricCardProps) {
  return (
    <div
      data-testid={testId}
      className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs"
    >
      <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
        {label}
      </p>
      <p
        className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${VALUE_TONE_CLASSES[tone]}`}
      >
        {value}
      </p>
      {sublabel ? (
        <p className="mt-1 text-xs text-slate-500">{sublabel}</p>
      ) : null}
    </div>
  );
}
