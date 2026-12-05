import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ModelMetrics } from '../../api/types';
import { formatDecimal } from '../../lib/format';

interface FeatureImportanceCardProps {
  features: ModelMetrics['feature_importance'];
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function FeatureImportanceCard({
  features,
}: FeatureImportanceCardProps) {
  const data = features.slice(0, 12);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-none">
      <h2 className="text-sm font-semibold text-slate-900">
        Global feature importance
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Mean absolute TreeSHAP contribution on the uncalibrated log-odds scale.
      </p>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 500, height: 256 }}
        >
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 16, bottom: 4, left: 16 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e4e4e0"
              horizontal={false}
            />
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: '#777871' }}
              tickFormatter={(val) => formatDecimal(asNumber(val), 2)}
            />
            <YAxis
              type="category"
              dataKey="feature"
              width={88}
              tick={{
                fontSize: 11,
                fill: '#3c3d39',
                fontFamily: 'JetBrains Mono',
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
              fill="#316a65"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
