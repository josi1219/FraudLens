import type { ModelMetrics, PolicyId } from '../../api/types';
import {
  formatDecimal,
  formatInteger,
  formatMoney,
  formatPercent,
} from '../../lib/format';

interface ModelComparisonTablesProps {
  metrics: ModelMetrics;
}

const POLICY_LABELS: Record<PolicyId, string> = {
  flag_nothing: 'Flag nothing',
  amount_rule: 'Amount rule',
  probability_rule: 'Probability rule',
  expected_loss_rule: 'Expected-loss rule',
};

export function ModelComparisonTables({ metrics }: ModelComparisonTablesProps) {
  const { model_comparison: models, policy_comparison: policies } = metrics;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-none">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Model comparison
          </h2>
          <p className="text-xs text-slate-500">
            LightGBM was the predetermined model family, compared against a
            class-weighted logistic regression baseline on the chronological
            test split.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th scope="col" className="px-5 py-2.5 text-left">
                  Model
                </th>
                <th scope="col" className="px-5 py-2.5 text-left">
                  Status
                </th>
                <th scope="col" className="px-5 py-2.5 text-right">
                  Validation AP
                </th>
                <th scope="col" className="px-5 py-2.5 text-right">
                  Test AP
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((row) => (
                <tr
                  key={row.model}
                  className={row.selected ? 'bg-indigo-50/50' : ''}
                >
                  <td className="px-5 py-3 font-mono text-xs font-medium text-slate-900">
                    {row.model}
                  </td>
                  <td className="px-5 py-3">
                    {row.selected ? (
                      <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
                        Primary model
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Baseline</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {formatDecimal(row.validation_average_precision, 3)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatDecimal(row.test_average_precision, 3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Policy comparison (test split)
            </h2>
            <p className="text-xs text-slate-500">
              Evaluated at {formatMoney(policies.review_cost)} review cost
              against {formatMoney(policies.baseline_loss)} baseline fraud loss.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left">
                  Policy
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Flagged
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Caught / Missed
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Precision
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Recall
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Policy loss
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Net savings
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {policies.policies.map((row) => {
                const isSelected = row.policy === 'expected_loss_rule';
                return (
                  <tr
                    key={row.policy}
                    className={isSelected ? 'bg-emerald-50/40' : ''}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">
                          {POLICY_LABELS[row.policy]}
                        </span>
                        {isSelected ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                            Active
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {row.description}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatInteger(row.flagged_count)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatInteger(row.caught_fraud_count)} /{' '}
                      {formatInteger(row.missed_fraud_count)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatPercent(row.precision)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatPercent(row.recall)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatMoney(row.policy_loss)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${
                        row.net_savings > 0
                          ? 'text-emerald-700'
                          : row.net_savings < 0
                            ? 'text-rose-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {formatMoney(row.net_savings)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
