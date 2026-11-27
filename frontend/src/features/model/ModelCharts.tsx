import type { ModelMetrics } from '../../api/types';
import { CalibrationCard } from './CalibrationCard';
import { CostSweepCard } from './CostSweepCard';
import { FeatureImportanceCard } from './FeatureImportanceCard';
import { PrecisionRecallCard } from './PrecisionRecallCard';

interface ModelChartsProps {
  metrics: ModelMetrics;
}

export function ModelCharts({ metrics }: ModelChartsProps) {
  return (
    <section
      aria-label="Model performance charts"
      className="grid gap-6 lg:grid-cols-2"
    >
      <PrecisionRecallCard points={metrics.precision_recall_curve} />
      <CalibrationCard points={metrics.calibration_curve} />
      <CostSweepCard sweep={metrics.cost_sweep} />
      <FeatureImportanceCard features={metrics.feature_importance} />
    </section>
  );
}
