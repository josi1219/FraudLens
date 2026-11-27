import { MAX_UPLOAD_MB, MAX_UPLOAD_ROWS } from '../../lib/constants';
import { formatInteger } from '../../lib/format';

export function SchemaInfoSection() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
      <h2 className="text-sm font-semibold text-slate-900">
        Expected CSV schema and limits
      </h2>
      <div className="mt-4 grid gap-6 text-sm md:grid-cols-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Required columns
          </p>
          <ul className="mt-2 space-y-1.5 text-slate-600">
            <li>
              <span className="font-mono text-xs font-medium text-slate-900">
                Time
              </span>{' '}
              — seconds elapsed since first transaction (finite, &ge; 0)
            </li>
            <li>
              <span className="font-mono text-xs font-medium text-slate-900">
                V1
              </span>{' '}
              …{' '}
              <span className="font-mono text-xs font-medium text-slate-900">
                V28
              </span>{' '}
              — anonymised PCA components (finite numbers)
            </li>
            <li>
              <span className="font-mono text-xs font-medium text-slate-900">
                Amount
              </span>{' '}
              — transaction amount in USD (finite, &ge; 0)
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Optional label column
          </p>
          <p className="mt-2 text-slate-600">
            Include{' '}
            <span className="font-mono text-xs font-medium text-slate-900">
              Class
            </span>{' '}
            (<span className="font-mono text-xs">0</span> legitimate,{' '}
            <span className="font-mono text-xs">1</span> fraud) to unlock
            realized net savings, precision, and recall alongside expected
            values.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Limits &amp; privacy
          </p>
          <ul className="mt-2 space-y-1.5 text-slate-600">
            <li>
              Up to{' '}
              <span className="font-medium text-slate-900">
                {MAX_UPLOAD_MB} MB
              </span>{' '}
              and{' '}
              <span className="font-medium text-slate-900">
                {formatInteger(MAX_UPLOAD_ROWS)} data rows
              </span>{' '}
              (minimum 1 row).
            </li>
            <li>
              Case-sensitive headers in any order; extra columns are ignored.
            </li>
            <li>
              Batches stay in memory only for your session and are never written
              to disk.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
