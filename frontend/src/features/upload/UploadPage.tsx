import {
  ArrowRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Play,
  UploadCloud,
} from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_DOCS_URL, DEMO_SAMPLE_CSV_URL } from '../../api/batches';
import {
  useCreateDemoBatchMutation,
  useDownloadDemoSampleMutation,
  useUploadBatchMutation,
} from '../../api/queries';
import type { BatchCreated } from '../../api/types';
import { useServerWaking } from '../../api/wakeTracker';
import { saveBatchMeta } from '../../lib/batchMeta';
import { MAX_UPLOAD_MB, MAX_UPLOAD_ROWS } from '../../lib/constants';
import { triggerBlobDownload } from '../../lib/download';
import { formatInteger } from '../../lib/format';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { UploadErrorAlert } from './UploadErrorAlert';

export function UploadPage() {
  useDocumentTitle('Upload & Demo');

  const navigate = useNavigate();
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const isWaking = useServerWaking();
  const demoMutation = useCreateDemoBatchMutation();
  const uploadMutation = useUploadBatchMutation();
  const sampleCsvMutation = useDownloadDemoSampleMutation();

  const isSubmitting = demoMutation.isPending || uploadMutation.isPending;
  const activeError =
    uploadMutation.error ?? demoMutation.error ?? sampleCsvMutation.error;

  function openBatch(created: BatchCreated): void {
    saveBatchMeta(created);
    navigate(`/batches/${created.batch_id}`, { state: { batch: created } });
  }

  function handleLoadDemo(): void {
    uploadMutation.reset();
    demoMutation.mutate(undefined, {
      onSuccess: openBatch,
    });
  }

  function submitFile(file: File): void {
    demoMutation.reset();
    setSelectedFileName(file.name);
    uploadMutation.mutate(file, {
      onSuccess: openBatch,
    });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (file) {
      submitFile(file);
    }
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) {
      return;
    }
    const file = event.dataTransfer.files[0];
    if (file) {
      submitFile(file);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    if (!isSubmitting) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(): void {
    setIsDragging(false);
  }

  function handleSampleCsvClick(
    event: React.MouseEvent<HTMLAnchorElement>,
  ): void {
    event.preventDefault();
    sampleCsvMutation.mutate(undefined, {
      onSuccess: ({ blob, filename }) => {
        triggerBlobDownload(blob, filename);
      },
    });
  }

  return (
    <div className="space-y-8">
      <section className="max-w-3xl">
        <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
          Cost-optimised fraud triage
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Upload transactions and get a cost-optimised review queue, with a
          reason for every flag.
        </h1>
        <p className="mt-3 text-base text-slate-600">
          FraudLens scores every transaction with calibrated probabilities and
          flags an item only when{' '}
          <span className="font-mono text-sm text-slate-800">
            fraud_probability × amount ≥ review_cost
          </span>
          .
        </p>
      </section>

      {activeError ? <UploadErrorAlert error={activeError} /> : null}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              Instant walkthrough
            </div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">
              Try with bundled card transactions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Score 10,000 European cardholder transactions with ground-truth
              fraud labels included. Tune the manual review cost slider, inspect
              per-row TreeSHAP reasons, and compare expected versus realized
              savings.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <button
              type="button"
              data-testid="load-demo-button"
              onClick={handleLoadDemo}
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {demoMutation.isPending
                ? 'Scoring demo data...'
                : 'Load demo data'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {demoMutation.isPending && isWaking ? (
              <p className="text-center text-xs font-medium text-sky-800">
                Waking up the server, free hosting sleeps when idle.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <a
                href={DEMO_SAMPLE_CSV_URL}
                download="demo_batch.csv"
                onClick={handleSampleCsvClick}
                className="inline-flex items-center gap-1.5 font-medium text-indigo-700 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {sampleCsvMutation.isPending
                  ? 'Preparing CSV...'
                  : 'Download demo CSV'}
              </a>

              <div className="flex items-center gap-4">
                <Link
                  to="/model"
                  className="font-medium text-slate-700 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  Model card
                </Link>
                <a
                  href={API_DOCS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  API docs
                  <ExternalLink
                    className="h-3 w-3 text-slate-400"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Upload a transaction CSV
            </h2>
            <span className="font-mono text-xs text-slate-500">
              Max {MAX_UPLOAD_MB} MB · {formatInteger(MAX_UPLOAD_ROWS)} rows
            </span>
          </div>

          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`mt-4 flex min-h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/70'
                : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
            }`}
          >
            <UploadCloud
              className="h-8 w-8 text-slate-400"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-slate-800">
              {uploadMutation.isPending
                ? `Scoring ${selectedFileName ?? 'CSV'}...`
                : 'Drag and drop a CSV file here'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              UTF-8 comma-delimited CSV with header row
            </p>

            {uploadMutation.isPending && isWaking ? (
              <p className="mt-2 text-xs font-medium text-sky-800">
                Waking up the server, free hosting sleeps when idle.
              </p>
            ) : null}

            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              disabled={isSubmitting}
              aria-label="Choose CSV file"
              className="sr-only"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <FileSpreadsheet
                className="h-3.5 w-3.5 text-slate-500"
                aria-hidden="true"
              />
              Choose CSV file
            </button>
          </div>
        </div>
      </section>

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
              Limits & privacy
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
                Batches stay in memory only for your session and are never
                written to disk.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
