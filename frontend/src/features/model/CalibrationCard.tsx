import {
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
import { formatDecimal, formatInteger } from '../../lib/format';

interface CalibrationCardProps {
  points: ModelMetrics['calibration_curve'];
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function CalibrationCard({ points }: CalibrationCardProps) {
  const sortedPoints = [...points].sort(
    (left, right) => left.mean_predicted - right.mean_predicted,
  );
  const data = [
    {
      mean_predicted: 0,
      perfect: 0,
      fraction_positive: null as number | null,
      count: null as number | null,
    },
    ...sortedPoints.map((point) => ({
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

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-none">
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
            data={data}
            margin={{ top: 8, right: 12, bottom: 16, left: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
            <XAxis
              type="number"
              dataKey="mean_predicted"
              domain={[0, 1]}
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
              tick={{ fontSize: 11, fill: '#777871' }}
              tickFormatter={(val) => formatDecimal(asNumber(val), 1)}
              label={{
                value: 'Mean predicted probability',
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
            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
            />
            <Line
              type="linear"
              dataKey="perfect"
              name="Ideal calibration"
              stroke="#a7a7a1"
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="fraction_positive"
              name="Observed positive rate"
              stroke="#111214"
              strokeWidth={2}
              dot={{ r: 3.5, fill: '#111214' }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
