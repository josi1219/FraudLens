import { Clock, Play, Upload } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCreateDemoBatchMutation } from '../../api/queries';
import { saveBatchMeta } from '../../lib/batchMeta';

export function ExpiredBatchState() {
  const navigate = useNavigate();
  const demoMutation = useCreateDemoBatchMutation();

  function handleLoadDemo(): void {
    demoMutation.mutate(undefined, {
      onSuccess: (created) => {
        saveBatchMeta(created);
        navigate(`/batches/${created.batch_id}`, { state: { batch: created } });
      },
    });
  }

  return (
    <section
      data-testid="expired-batch-state"
      className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-8 text-center shadow-none"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <Clock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">
        This batch expired, upload again
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Scored batches live in server memory temporarily and are cleared on
        expiration or restart. Upload your CSV again or load a fresh copy of the
        demo dataset.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          Upload again
        </Link>

        <button
          type="button"
          onClick={handleLoadDemo}
          disabled={demoMutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {demoMutation.isPending ? 'Loading demo...' : 'Load demo data'}
        </button>
      </div>
    </section>
  );
}
