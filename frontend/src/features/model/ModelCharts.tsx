import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ModelMetrics } from '../../api/types';
import {
  formatDecimal,
  formatInteger,
  formatMoney,
  formatWholeMoney,
} from '../../lib/format';

interface ModelChartsProps {
  metrics: ModelMetrics;
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ModelCharts({ metrics }: ModelChartsProps) {
  const calibrationData = [
    {
      mean_predicted: 0,
      perfect: 0,
      fraction_positive: null as number | null,
      count: null as number | null,
    },
    ...metrics.calibration_curve.map((point) => ({
      mean_predicted: point.mean_predicted,
      perfect: point.mean_predicted,
      fraction_positive: point.fraction_positive as number | null,
      count: point.count as number | null,
    })),
    {
      mean_predicted: 1,
      perfect: 1,
      fraction_positive: null as number | null,
      count: null as number | null,
    },
  ];

  const sweepData = metrics.cost_sweep.map((row) => ({
    review_cost: row.review_cost,
    expected_loss_rule: row.net_savings.expected_loss_rule,
    probability_rule: row.net_savings.probability_rule,
    amount_rule: row.net_savings.amount_rule,
  }));

  const featureData = [...metrics.feature_importance].slice(0, 12);

  return (
    <section
      aria-label="Model performance charts"
      className="grid gap-6 lg:grid-cols-2"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Precision-recall curve (test)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Trade-off between fraud recall and alert precision across thresholds.
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 256 }}
          >
            <AreaChart
              data={metrics.precision_recall_curve}
              margin={{ top: 8, right: 12, bottom: 16, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="recall"
                domain={[0, 1]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
                label={{
                  value: 'Recall',
                  position: 'insideBottom',
                  offset: -8,
                  fontSize: 11,
                  fill: '#475569',
                }}
              />
              <YAxis
                type="number"
                domain={[0, 1]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
              />
              <Tooltip
                formatter={(val) => [
                  formatDecimal(asNumber(val), 3),
                  'Precision',
                ]}
                labelFormatter={(val) =>
                  `Recall ${formatDecimal(asNumber(val), 3)}`
                }
              />
              <Area
                type="monotone"
                dataKey="precision"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="#e0e7ff"
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Calibration curve (test)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Observed fraud frequency versus predicted probability (dashed line is
          ideal).
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 256 }}
          >
            <LineChart
              data={calibrationData}
              margin={{ top: 8, right: 12, bottom: 16, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="mean_predicted"
                domain={[0, 1]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
                label={{
                  value: 'Mean predicted probability',
                  position: 'insideBottom',
                  offset: -8,
                  fontSize: 11,
                  fill: '#475569',
                }}
              />
              <YAxis
                type="number"
                domain={[0, 1]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
              />
              <Tooltip
                formatter={(val, name) => {
                  if (val === null || val === undefined) {
                    return ['—', String(name ?? '')];
                  }
                  return [formatDecimal(asNumber(val), 4), String(name ?? '')];
                }}
                labelFormatter={(val, payload) => {
                  const first = payload?.[0]?.payload as
                    { count?: number | null } | undefined;
                  const countLabel =
                    first?.count !== null && first?.count !== undefined
                      ? ` · n=${formatInteger(first.count)}`
                      : '';
                  return `Predicted ${formatDecimal(asNumber(val), 3)}${countLabel}`;
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="linear"
                dataKey="perfect"
                name="Ideal calibration"
                stroke="#94a3b8"
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="fraction_positive"
                name="Observed positive rate"
                stroke="#0f172a"
                strokeWidth={2}
                dot={{ r: 3.5, fill: '#0f172a' }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Net savings vs review cost
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Test-split savings across review costs compared to reviewing nothing.
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 256 }}
          >
            <LineChart
              data={sweepData}
              margin={{ top: 8, right: 12, bottom: 16, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="review_cost"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatWholeMoney(asNumber(val))}
                label={{
                  value: 'Review cost (USD)',
                  position: 'insideBottom',
                  offset: -8,
                  fontSize: 11,
                  fill: '#475569',
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatWholeMoney(asNumber(val))}
              />
              <Tooltip
                formatter={(val, name) => [
                  formatMoney(asNumber(val)),
                  String(name ?? ''),
                ]}
                labelFormatter={(val) =>
                  `Review cost ${formatMoney(asNumber(val))}`
                }
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="expected_loss_rule"
                name="Expected-loss rule"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="probability_rule"
                name="Probability cutoff"
                stroke="#0284c7"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="amount_rule"
                name="Amount cutoff"
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Global feature importance
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Mean absolute TreeSHAP contribution on the uncalibrated log-odds
          scale.
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 256 }}
          >
            <BarChart
              data={featureData}
              layout="vertical"
              margin={{ top: 4, right: 16, bottom: 4, left: 16 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => formatDecimal(asNumber(val), 2)}
              />
              <YAxis
                type="category"
                dataKey="feature"
                width={56}
                tick={{
                  fontSize: 11,
                  fill: '#334155',
                  fontFamily: 'monospace',
                }}
              />
              <Tooltip
                formatter={(val) => [
                  formatDecimal(asNumber(val), 3),
                  'Mean |SHAP| (log-odds)',
                ]}
              />
              <Bar
                dataKey="mean_abs_contribution"
                fill="#0f172a"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
