import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ModelMetrics } from '../../api/types';
import { formatMoney, formatWholeMoney } from '../../lib/format';

interface CostSweepCardProps {
  sweep: ModelMetrics['cost_sweep'];
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function CostSweepCard({ sweep }: CostSweepCardProps) {
  const data = sweep.map((row) => ({
    review_cost: row.review_cost,
    expected_loss_rule: row.net_savings.expected_loss_rule,
    probability_rule: row.net_savings.probability_rule,
    amount_rule: row.net_savings.amount_rule,
  }));

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-none">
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
            data={data}
            margin={{ top: 8, right: 12, bottom: 16, left: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
            <ReferenceLine y={0} stroke="#d3d3cf" strokeDasharray="3 3" />
            <XAxis
              dataKey="review_cost"
              tick={{ fontSize: 11, fill: '#777871' }}
              tickFormatter={(val) => {
                const numeric = asNumber(val);
                return numeric < 1
                  ? formatMoney(numeric)
                  : formatWholeMoney(numeric);
              }}
              label={{
                value: 'Review cost (USD)',
                position: 'insideBottom',
                offset: -8,
                fontSize: 11,
                fill: '#5e5f5a',
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#777871' }}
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
            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
            />
            <Line
              type="monotone"
              dataKey="expected_loss_rule"
              name="Expected-loss rule"
              stroke="#15803d"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="probability_rule"
              name="Probability cutoff"
              stroke="#4b7771"
              strokeWidth={2}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="amount_rule"
              name="Amount cutoff"
              stroke="#a7a7a1"
              strokeDasharray="4 4"
              strokeWidth={2}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
