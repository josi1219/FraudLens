import type { BatchSummary } from '../../api/types';
import { formatInteger, formatMoney, formatPercent } from '../../lib/format';

interface SummarySectionProps {
  summary: BatchSummary;
  isStale: boolean;
}

export function SummarySection({ summary, isStale }: SummarySectionProps) {
  const { expected, realized } = summary;
  const expectedTone = expected.net_savings >= 0 ? 'positive' : 'negative';
  const realizedTone =
    realized !== null
      ? realized.net_savings >= 0
        ? 'positive'
        : 'negative'
      : 'neutral';

  return (
    <section
      aria-label="Batch cost summary"
      className={`space-y-4 transition-opacity ${isStale ? 'opacity-75' : 'opacity-100'}`}
    >
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-y-0">
        <div data-testid="card-transactions" className="min-w-0 p-3.5 sm:p-4">
          <p className="text-xs text-slate-500">Transactions</p>
          <p className="mt-1 font-mono text-lg font-medium text-slate-900 tabular-nums sm:text-xl">
            {formatInteger(summary.transaction_count)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Volume {formatMoney(summary.total_amount)}
          </p>
        </div>
        <div data-testid="card-flagged" className="min-w-0 p-3.5 sm:p-4">
          <p className="text-xs text-slate-500">Flagged for review</p>
          <p className="mt-1 font-mono text-lg font-medium text-rose-700 tabular-nums sm:text-xl">
            {formatInteger(summary.flagged_count)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {formatPercent(summary.flagged_rate)} of batch
          </p>
        </div>
        <div data-testid="card-flagged-amount" className="min-w-0 p-3.5 sm:p-4">
          <p className="text-xs text-slate-500">Flagged volume</p>
          <p className="mt-1 font-mono text-lg font-medium text-slate-900 tabular-nums sm:text-xl">
            {formatMoney(summary.flagged_amount)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            of {formatMoney(summary.total_amount)} total
          </p>
        </div>
        <div
          data-testid="card-expected-savings"
          className={`min-w-0 p-3.5 sm:p-4 ${
            expectedTone === 'positive' ? 'bg-emerald-50/50' : ''
          }`}
        >
          <p className="text-xs text-slate-600">Expected net savings</p>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums sm:text-2xl ${
              expectedTone === 'positive' ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatMoney(expected.net_savings)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Model estimate vs flag nothing
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          data-testid="panel-expected-costs"
          className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Expected costs
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Estimated from calibrated probabilities at{' '}
            {formatMoney(summary.review_cost)} per manual review.
          </p>

          <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Baseline loss
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatMoney(expected.baseline_loss)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Policy loss
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatMoney(expected.policy_loss)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 uppercase">
                Net savings
              </dt>
              <dd
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  expected.net_savings >= 0
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {formatMoney(expected.net_savings)}
              </dd>
            </div>
          </dl>
        </div>

        <div
          data-testid="panel-realized-costs"
          className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Realized outcomes (ground-truth labels)
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                realized !== null
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {realized !== null ? 'Class column present' : 'Unlabeled batch'}
            </span>
          </div>

          {realized !== null ? (
            <>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">
                Transactions below the expected-loss cutoff are skipped when
                review costs more than their expected loss; this can include
                low-dollar frauds.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Measured on {formatInteger(realized.fraud_count)} actual frauds:{' '}
                <span className="font-medium text-slate-700">
                  {formatInteger(realized.caught_fraud_count)} caught
                </span>
                , {formatInteger(realized.missed_fraud_count)} missed.
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] font-medium text-slate-500 uppercase">
                    Realized savings
                  </dt>
                  <dd
                    data-testid="realized-net-savings"
                    className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                      realizedTone === 'positive'
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {formatMoney(realized.net_savings)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-slate-500 uppercase">
                    Precision
                  </dt>
                  <dd
                    data-testid="realized-precision"
                    className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums"
                  >
                    {formatPercent(realized.precision)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-slate-500 uppercase">
                    Recall
                  </dt>
                  <dd
                    data-testid="realized-recall"
                    className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums"
                  >
                    {formatPercent(realized.recall)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-slate-500 uppercase">
                    Policy loss
                  </dt>
                  <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatMoney(realized.policy_loss)}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              This upload did not include a{' '}
              <span className="font-mono text-xs">Class</span> column. Realized
              net savings, precision, and recall appear automatically when
              labels are provided.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
