import { useId } from 'react';
import {
  REVIEW_COST_MAX,
  REVIEW_COST_MIN,
  REVIEW_COST_STEP,
} from '../../lib/constants';
import { formatMoney } from '../../lib/format';

interface ReviewCostSliderProps {
  value: number;
  appliedValue: number;
  isUpdating: boolean;
  onChange: (nextCost: number) => void;
}

const PRESET_COSTS = [1, 5, 15, 25, 50, 100] as const;

export function ReviewCostSlider({
  value,
  appliedValue,
  isUpdating,
  onChange,
}: ReviewCostSliderProps) {
  const sliderId = useId();
  const isPendingDebounce = value !== appliedValue;

  return (
    <section
      aria-label="Review cost control"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <label
            htmlFor={sliderId}
            className="text-sm font-semibold text-slate-900"
          >
            Manual review cost per transaction
          </label>
          <p className="mt-0.5 text-xs text-slate-600">
            Flag when{' '}
            <span className="font-mono text-slate-800">
              fraud_probability × amount &ge; {formatMoney(value)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isPendingDebounce || isUpdating ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
              Updating...
            </span>
          ) : null}
          <output
            htmlFor={sliderId}
            data-testid="review-cost-value"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums"
          >
            {formatMoney(value)}
          </output>
        </div>
      </div>

      <div className="mt-4">
        <input
          id={sliderId}
          type="range"
          min={REVIEW_COST_MIN}
          max={REVIEW_COST_MAX}
          step={REVIEW_COST_STEP}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-valuemin={REVIEW_COST_MIN}
          aria-valuemax={REVIEW_COST_MAX}
          aria-valuenow={value}
          aria-valuetext={formatMoney(value)}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-slate-500">
            {formatMoney(REVIEW_COST_MIN)}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PRESET_COSTS.map((preset) => {
              const active = value === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange(preset)}
                  className={`rounded-md px-2 py-0.5 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    active
                      ? 'bg-slate-900 font-medium text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {formatMoney(preset)}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            {formatMoney(REVIEW_COST_MAX)}
          </span>
        </div>
      </div>
    </section>
  );
}
