import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ModelMetrics } from '../../api/types';
import { formatDecimal } from '../../lib/format';

interface PrecisionRecallCardProps {
  points: ModelMetrics['precision_recall_curve'];
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function PrecisionRecallCard({ points }: PrecisionRecallCardProps) {
  const sortedPoints = [...points].sort(
    (left, right) =>
      left.recall - right.recall || right.precision - left.precision,
  );

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-none">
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
            data={sortedPoints}
            margin={{ top: 8, right: 12, bottom: 16, left: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
            <XAxis
              type="number"
              dataKey="recall"
              domain={[0, 1]}
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
              tick={{ fontSize: 11, fill: '#777871' }}
              tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
              label={{
                value: 'Recall',
                position: 'insideBottom',
                offset: -8,
                fontSize: 11,
                fill: '#5e5f5a',
              }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
              tick={{ fontSize: 11, fill: '#777871' }}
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
              type="linear"
              dataKey="precision"
              stroke="#316a65"
              strokeWidth={2}
              fill="#dceae8"
              fillOpacity={0.6}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
