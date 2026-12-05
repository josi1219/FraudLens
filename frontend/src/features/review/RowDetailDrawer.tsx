import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { QueueItem } from '../../api/types';
import {
  formatElapsedTime,
  formatFeatureValue,
  formatMoney,
  formatProbability,
  formatSignedNumber,
} from '../../lib/format';

interface RowDetailDrawerProps {
  item: QueueItem | null;
  reviewCost: number;
  onClose: () => void;
  onNavigate: (direction: 'previous' | 'next') => void;
  canNavigatePrevious: boolean;
  canNavigateNext: boolean;
}

export function RowDetailDrawer({
  item,
  reviewCost,
  onClose,
  onNavigate,
  canNavigatePrevious,
  canNavigateNext,
}: RowDetailDrawerProps) {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isOpen = item !== null;
  const navigationRef = useRef({
    onNavigate,
    canNavigatePrevious,
    canNavigateNext,
  });

  useEffect(() => {
    navigationRef.current = {
      onNavigate,
      canNavigatePrevious,
      canNavigateNext,
    };
  }, [onNavigate, canNavigatePrevious, canNavigateNext]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousActive =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        if (navigationRef.current.canNavigatePrevious) {
          event.preventDefault();
          navigationRef.current.onNavigate('previous');
        }
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        if (navigationRef.current.canNavigateNext) {
          event.preventDefault();
          navigationRef.current.onNavigate('next');
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousActive?.focus();
    };
  }, [isOpen, onClose]);

  if (!item) {
    return null;
  }

  const reasons = item.top_reasons.slice(0, 5);
  const maxAbsContribution = Math.max(
    0.01,
    ...reasons.map((reason) => Math.abs(reason.contribution)),
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/30"
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="row-detail-drawer"
        className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-none"
      >
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id={titleId}
                  aria-live="polite"
                  className="font-mono text-lg font-semibold text-slate-900 tabular-nums"
                >
                  Transaction #{item.row_id}
                </h2>
                {item.actual_class === 1 ? (
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800">
                    Actual: Fraud
                  </span>
                ) : null}
                {item.actual_class === 0 ? (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                    Actual: Legit
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                {formatElapsedTime(item.time)}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close transaction details"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Flagged transaction navigation"
            className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3"
          >
            <button
              type="button"
              onClick={() => onNavigate('previous')}
              disabled={!canNavigatePrevious}
              aria-label="Previous flagged transaction"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <span className="text-[11px] text-slate-500">
              Use ← / → or ↑ / ↓ to navigate
            </span>
            <button
              type="button"
              onClick={() => onNavigate('next')}
              disabled={!canNavigateNext}
              aria-label="Next flagged transaction"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        </div>

        <div className="flex-1 space-y-6 p-5 sm:p-6">
          <dl className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Amount
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatMoney(item.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Fraud prob.
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatProbability(item.fraud_probability)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Expected loss
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-rose-700 tabular-nums">
                {formatMoney(item.expected_loss)}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-600">
            Flagged because expected loss ({formatMoney(item.expected_loss)})
            meets or exceeds the {formatMoney(reviewCost)} manual review cost.
          </p>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Top {reasons.length} reasons pushing this score
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Contributions are on the model&apos;s log-odds scale (positive
              pushes towards fraud, negative away), not percentage points.
            </p>

            <div
              className="mt-4 space-y-3"
              aria-label="Feature contributions diverging bar chart"
            >
              {reasons.map((reason) => {
                const isPositive = reason.contribution >= 0;
                const widthPercent = Math.min(
                  100,
                  Math.round(
                    (Math.abs(reason.contribution) / maxAbsContribution) * 100,
                  ),
                );

                return (
                  <div key={reason.feature} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-medium text-slate-800">
                        {reason.feature}{' '}
                        <span className="font-normal text-slate-500">
                          ({formatFeatureValue(reason.feature, reason.value)})
                        </span>
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isPositive ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatSignedNumber(reason.contribution)}
                      </span>
                    </div>

                    <div className="relative grid h-5 grid-cols-2 items-center overflow-hidden rounded bg-slate-100">
                      <div className="flex h-full justify-end border-r border-slate-300">
                        {!isPositive ? (
                          <div
                            className="h-full rounded-l bg-emerald-600"
                            style={{ width: `${widthPercent}%` }}
                          />
                        ) : null}
                      </div>
                      <div className="flex h-full justify-start">
                        {isPositive ? (
                          <div
                            className="h-full rounded-r bg-rose-500"
                            style={{ width: `${widthPercent}%` }}
                          />
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Raw feature values
            </h4>
            <table className="mt-2 w-full divide-y divide-slate-200 text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th scope="col" className="py-1.5 font-medium">
                    Feature
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Raw value
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Log-odds
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {reasons.map((reason) => (
                  <tr key={reason.feature}>
                    <td className="py-1.5 font-medium text-slate-900">
                      {reason.feature}
                    </td>
                    <td className="py-1.5 text-right text-slate-700">
                      {formatFeatureValue(reason.feature, reason.value)}
                    </td>
                    <td
                      className={`py-1.5 text-right font-medium ${
                        reason.contribution >= 0
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatSignedNumber(reason.contribution)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </aside>
    </div>
  );
}
