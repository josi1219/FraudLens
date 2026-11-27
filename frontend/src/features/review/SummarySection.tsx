import type { BatchSummary } from '../../api/types';
import { MetricCard } from '../../components/MetricCard';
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Transactions"
          value={formatInteger(summary.transaction_count)}
          sublabel={`Total volume ${formatMoney(summary.total_amount)}`}
          testId="card-transactions"
        />
        <MetricCard
          label="Flagged for review"
          value={formatInteger(summary.flagged_count)}
          sublabel={`${formatPercent(summary.flagged_rate)} of batch`}
          testId="card-flagged"
        />
        <MetricCard
          label="Flagged volume"
          value={formatMoney(summary.flagged_amount)}
          sublabel={`of ${formatMoney(summary.total_amount)} total`}
          testId="card-flagged-amount"
        />
        <MetricCard
          label="Expected net savings"
          value={formatMoney(expected.net_savings)}
          sublabel="Model estimate vs flag nothing"
          tone={expectedTone}
          testId="card-expected-savings"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          data-testid="panel-expected-costs"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Expected costs (model estimate)
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Always available
            </span>
          </div>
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
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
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
