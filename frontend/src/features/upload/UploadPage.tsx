import {
  ArrowRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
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
  useModelCardQuery,
  useUploadBatchMutation,
} from '../../api/queries';
import type { BatchCreated } from '../../api/types';
import { useServerWaking } from '../../api/wakeTracker';
import { saveBatchMeta } from '../../lib/batchMeta';
import { MAX_UPLOAD_MB, MAX_UPLOAD_ROWS } from '../../lib/constants';
import { triggerBlobDownload } from '../../lib/download';
import { formatDecimal, formatInteger } from '../../lib/format';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { SchemaInfoSection } from './SchemaInfoSection';
import { UploadErrorAlert } from './UploadErrorAlert';

const SCORE_REQUEST_EXAMPLE = JSON.stringify(
  {
    review_cost: 5,
    transactions: [
      {
        Time: 1234,
        ...Object.fromEntries(
          Array.from({ length: 28 }, (_, index) => [`V${index + 1}`, 0]),
        ),
        Amount: 50,
      },
    ],
  },
  null,
  2,
);

export function UploadPage() {
  useDocumentTitle('Upload & Demo');

  const navigate = useNavigate();
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const isWaking = useServerWaking();
  const modelCardQuery = useModelCardQuery();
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
    <div className="space-y-6">
      <section className="max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Upload transactions and get a cost-optimised review queue, with a
          reason for every flag.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">
          FraudLens scores every transaction with calibrated probabilities and
          flags an item only when{' '}
          <span className="font-mono text-sm text-slate-800 tabular-nums">
            fraud_probability × amount ≥ review_cost
          </span>
          .
        </p>
      </section>

      <section
        aria-label="Live model status"
        aria-live="polite"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-slate-200 py-2.5 text-xs"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            modelCardQuery.data?.metadata.is_stub
              ? 'bg-amber-500'
              : 'bg-emerald-600'
          }`}
          aria-hidden="true"
        />
        {modelCardQuery.data ? (
          <>
            <span className="font-medium text-slate-800">
              {modelCardQuery.data.metadata.algorithm}
            </span>
            <span className="font-mono text-slate-600 tabular-nums">
              v{modelCardQuery.data.metadata.model_version}
            </span>
            <span className="text-slate-500">
              Test AP{' '}
              <span className="font-mono text-slate-800 tabular-nums">
                {formatDecimal(
                  modelCardQuery.data.metrics.average_precision.value,
                  3,
                )}
              </span>
            </span>
          </>
        ) : modelCardQuery.isError ? (
          <span className="text-rose-700">
            Model status unavailable: {modelCardQuery.error.message}
          </span>
        ) : (
          <span className="text-slate-500">Checking live model status…</span>
        )}
      </section>

      {activeError ? <UploadErrorAlert error={activeError} /> : null}

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div>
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
              aria-busy={demoMutation.isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {demoMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              {demoMutation.isPending
                ? 'Scoring demo data...'
                : 'Load demo data'}
              {!demoMutation.isPending ? (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              ) : null}
            </button>

            {demoMutation.isPending && isWaking ? (
              <p className="text-center text-xs font-medium text-indigo-800">
                Waking up the server, free hosting sleeps when idle.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-600">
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

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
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
            aria-busy={uploadMutation.isPending}
            className={`mt-4 flex min-h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/70'
                : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
            }`}
          >
            {uploadMutation.isPending ? (
              <Loader2
                className="h-8 w-8 animate-spin text-indigo-700"
                aria-hidden="true"
              />
            ) : (
              <UploadCloud
                className="h-8 w-8 text-slate-400"
                aria-hidden="true"
              />
            )}
            <p className="mt-3 text-sm font-medium text-slate-800">
              {uploadMutation.isPending
                ? `Scoring ${selectedFileName ?? 'CSV'}...`
                : 'Drag and drop a CSV file here'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              UTF-8 comma-delimited CSV with header row
            </p>

            {uploadMutation.isPending && isWaking ? (
              <p className="mt-2 text-xs font-medium text-indigo-800">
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
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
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

      <details className="rounded-lg border border-slate-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-700 marker:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
          Preview the POST /api/v1/score request
        </summary>
        <div className="grid gap-4 border-t border-slate-200 p-4 lg:grid-cols-2">
          <div>
            <h2 className="text-xs font-medium text-slate-600">cURL</h2>
            <pre className="mt-2 overflow-x-auto rounded-md bg-slate-50 p-3 font-mono text-[11px] leading-5 text-slate-800 tabular-nums">
              <code>{`curl -X POST /api/v1/score \\\n  -H "Content-Type: application/json" \\\n  --data '${SCORE_REQUEST_EXAMPLE}'`}</code>
            </pre>
          </div>
          <div>
            <h2 className="text-xs font-medium text-slate-600">JSON body</h2>
            <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-slate-50 p-3 font-mono text-[11px] leading-5 text-slate-800 tabular-nums">
              <code>{SCORE_REQUEST_EXAMPLE}</code>
            </pre>
          </div>
        </div>
      </details>

      <SchemaInfoSection />
    </div>
  );
}
