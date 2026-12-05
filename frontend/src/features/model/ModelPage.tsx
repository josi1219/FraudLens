import { useModelCardQuery } from '../../api/queries';
import { useServerWaking } from '../../api/wakeTracker';
import { ErrorBlock } from '../../components/ErrorBlock';
import { LoadingBlock } from '../../components/LoadingBlock';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { ModelCharts } from './ModelCharts';
import { ModelComparisonTables } from './ModelComparisonTables';
import { ModelOverviewSection } from './ModelOverviewSection';

export function ModelPage() {
  useDocumentTitle('Model Card');

  const modelCardQuery = useModelCardQuery();
  const isWaking = useServerWaking();

  if (modelCardQuery.isPending) {
    return (
      <div className="space-y-6">
        <section>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Model Card
          </h1>
        </section>
        <LoadingBlock
          label="Loading model card and evaluation metrics..."
          isWaking={isWaking}
          rows={6}
        />
      </div>
    );
  }

  if (modelCardQuery.error) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Model Card
        </h1>
        <ErrorBlock
          title="Could not load model card"
          message={modelCardQuery.error.message}
          action={
            <button
              type="button"
              onClick={() => void modelCardQuery.refetch()}
              className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const modelCard = modelCardQuery.data;

  if (!modelCard) {
    return (
      <ErrorBlock
        title="Model card unavailable"
        message="No model metadata was returned by the server."
      />
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Model Card
        </h1>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          {modelCard.metadata.algorithm} — calibrated fraud probability model
          evaluated once on the chronological test split.
        </p>
      </section>

      <ModelOverviewSection modelCard={modelCard} />

      <ModelCharts metrics={modelCard.metrics} />

      <ModelComparisonTables metrics={modelCard.metrics} />

      <section
        aria-label="Model limitations"
        data-testid="model-limitations"
        className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-none"
      >
        <h2 className="text-sm font-semibold text-slate-900">
          Known limitations
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          {modelCard.metadata.limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
