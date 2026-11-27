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
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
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
              tick={{ fontSize: 11, fill: '#334155', fontFamily: 'monospace' }}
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
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
