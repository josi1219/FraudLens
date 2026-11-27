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
  return (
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
            data={points}
            margin={{ top: 8, right: 12, bottom: 16, left: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              type="number"
              dataKey="recall"
              domain={[0, 1]}
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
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
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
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
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
