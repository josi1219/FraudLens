import { useEffect, useId, useRef, useState } from 'react';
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
  const costInputId = useId();
  const costInputRef = useRef<HTMLInputElement>(null);
  const [draftCost, setDraftCost] = useState(value.toFixed(2));
  const isPendingDebounce = value !== appliedValue;

  useEffect(() => {
    if (document.activeElement !== costInputRef.current) {
      setDraftCost(value.toFixed(2));
    }
  }, [value]);

  function handleTypedCost(rawValue: string): void {
    setDraftCost(rawValue);
    if (!rawValue.trim()) {
      return;
    }

    const parsed = Number(rawValue);
    if (
      Number.isFinite(parsed) &&
      parsed >= REVIEW_COST_MIN &&
      parsed <= REVIEW_COST_MAX
    ) {
      onChange(parsed);
    }
  }

  function normalizeTypedCost(): void {
    const parsed = Number(draftCost);
    if (
      !draftCost.trim() ||
      !Number.isFinite(parsed) ||
      parsed < REVIEW_COST_MIN ||
      parsed > REVIEW_COST_MAX
    ) {
      setDraftCost(value.toFixed(2));
      return;
    }
    setDraftCost(parsed.toFixed(2));
    onChange(parsed);
  }

  return (
    <section
      aria-label="Review cost control"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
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

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {isPendingDebounce || isUpdating ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
              Updating...
            </span>
          ) : null}
          <output
            htmlFor={sliderId}
            data-testid="review-cost-value"
            className="font-mono text-base font-semibold text-slate-900 tabular-nums"
          >
            {formatMoney(value)}
          </output>
          <label htmlFor={costInputId} className="sr-only">
            Exact review cost
          </label>
          <span className="flex items-center rounded-md border border-slate-300 bg-white px-2 font-mono text-sm text-slate-500 tabular-nums focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-100">
            <span aria-hidden="true">$</span>
            <input
              ref={costInputRef}
              id={costInputId}
              type="number"
              min={REVIEW_COST_MIN}
              max={REVIEW_COST_MAX}
              step="0.01"
              inputMode="decimal"
              value={draftCost}
              onChange={(event) => handleTypedCost(event.target.value)}
              onBlur={normalizeTypedCost}
              aria-label="Exact review cost"
              className="w-20 border-0 bg-transparent py-1.5 pl-1 text-right font-mono text-sm text-slate-900 outline-none tabular-nums focus:ring-0"
            />
          </span>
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
          onChange={(event) => {
            const nextCost = Number(event.target.value);
            setDraftCost(nextCost.toFixed(2));
            onChange(nextCost);
          }}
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
                  className={`rounded-md px-2 py-0.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    active
                      ? 'bg-indigo-700 font-medium text-white'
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
