import { ExternalLink } from 'lucide-react';
import type { ModelCard } from '../../api/types';
import { MetricCard } from '../../components/MetricCard';
import {
  formatDecimal,
  formatElapsedTime,
  formatInteger,
  formatMoney,
  formatPercent,
  formatUtcDateTime,
} from '../../lib/format';

interface ModelOverviewSectionProps {
  modelCard: ModelCard;
}

export function ModelOverviewSection({ modelCard }: ModelOverviewSectionProps) {
  const { metadata, metrics } = modelCard;
  const {
    average_precision: ap,
    brier_score: brier,
    roc_auc: rocAuc,
  } = metrics;
  const { dataset, split } = metadata;

  const splitRows = [
    { name: 'Train', data: split.train },
    { name: 'Validation', data: split.validation },
    { name: 'Test', data: split.test },
  ] as const;

  const libraries = Object.entries(metadata.library_versions)
    .map(([pkg, version]) => `${pkg} ${version}`)
    .join(' · ');

  return (
    <div className="space-y-6">
      <section
        aria-label="Model evaluation summary"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard
          label="Average precision (test)"
          value={formatDecimal(ap.value, 3)}
          sublabel={`95% CI [${formatDecimal(ap.ci_low, 3)}, ${formatDecimal(ap.ci_high, 3)}] · ${formatInteger(ap.bootstrap_samples)} samples`}
          tone="accent"
          testId="model-ap-card"
        />
        <MetricCard
          label="Brier score (calibrated)"
          value={formatDecimal(brier.calibrated, 4)}
          sublabel={`Uncalibrated ${formatDecimal(brier.uncalibrated, 4)}`}
          tone="positive"
          testId="model-brier-card"
        />
        <MetricCard
          label="ROC-AUC (reference only)"
          value={formatDecimal(rocAuc, 3)}
          sublabel="Reported for reference only — not used for decisions"
          testId="model-roc-card"
        />
        <MetricCard
          label="Dataset fraud rate"
          value={formatPercent(dataset.fraud_rate, 2)}
          sublabel={`${formatInteger(dataset.fraud_count)} frauds in ${formatInteger(dataset.rows_after_dedup)} deduped rows`}
          testId="model-fraud-rate-card"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Artifact & training metadata
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <div>
              <dt className="text-slate-500">Algorithm</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {metadata.algorithm}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Calibration</dt>
              <dd className="mt-0.5 font-mono font-medium text-slate-900">
                {metadata.calibration_method}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Model version</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {metadata.model_version}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Trained at</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {formatUtcDateTime(metadata.trained_at)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Default review cost</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {formatMoney(metadata.default_review_cost)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Random seed</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {metadata.random_seed}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Runtime stack</dt>
              <dd className="mt-0.5 font-mono text-slate-700">{libraries}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Dataset SHA-256</dt>
              <dd
                title={metadata.data_sha256}
                className="mt-0.5 truncate font-mono text-[11px] text-slate-600"
              >
                {metadata.data_sha256}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {dataset.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatInteger(dataset.rows_raw)} raw rows ·{' '}
                {formatInteger(dataset.duplicates_removed)} duplicates removed ·{' '}
                <span className="font-medium text-slate-700">
                  {split.strategy} split
                </span>
              </p>
            </div>
            <a
              href={dataset.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Source
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full divide-y divide-slate-200 text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th scope="col" className="py-2 font-medium">
                    Split
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Rows
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Frauds
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Time window
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {splitRows.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 font-sans font-medium text-slate-900">
                      {row.name}
                    </td>
                    <td className="py-2 text-right text-slate-700">
                      {formatInteger(row.data.rows)}
                    </td>
                    <td className="py-2 text-right text-slate-700">
                      {formatInteger(row.data.fraud_count)}
                    </td>
                    <td className="py-2 text-right text-slate-600">
                      {formatElapsedTime(row.data.time_start)} –{' '}
                      {formatElapsedTime(row.data.time_end)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
