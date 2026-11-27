import { useParams } from 'react-router-dom';

export function ReviewPage() {
  const { batchId } = useParams<{ batchId: string }>();

  return (
    <section>
      <h1 className="text-2xl font-semibold text-slate-900">Review Queue</h1>
      <p className="mt-1 text-sm text-slate-600">Batch {batchId}</p>
    </section>
  );
}
