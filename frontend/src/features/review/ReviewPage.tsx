import { ArrowLeft, Download } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { isApiError } from '../../api/errors';
import {
  useBatchQueueQuery,
  useBatchSummaryQuery,
  useExportBatchMutation,
  useModelCardQuery,
} from '../../api/queries';
import type {
  BatchCreated,
  QueueItem,
  QueueSortBy,
  SortOrder,
} from '../../api/types';
import { useServerWaking } from '../../api/wakeTracker';
import { ErrorBlock } from '../../components/ErrorBlock';
import { LoadingBlock } from '../../components/LoadingBlock';
import { loadBatchMeta } from '../../lib/batchMeta';
import {
  DEFAULT_REVIEW_COST,
  QUEUE_PAGE_SIZE,
  SLIDER_DEBOUNCE_MS,
} from '../../lib/constants';
import { triggerBlobDownload } from '../../lib/download';
import { formatUtcDateTime } from '../../lib/format';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { ExpiredBatchState } from './ExpiredBatchState';
import { QueueTable } from './QueueTable';
import { ReviewCostSlider } from './ReviewCostSlider';
import { RowDetailDrawer } from './RowDetailDrawer';
import { SummarySection } from './SummarySection';

interface LocationState {
  batch?: BatchCreated;
}

export function ReviewPage() {
  useDocumentTitle('Review Queue');

  const { batchId = '' } = useParams<{ batchId: string }>();
  const location = useLocation();
  const routeState = (location.state as LocationState | null) ?? null;
  const batchMeta = routeState?.batch ?? loadBatchMeta(batchId);

  const modelCardQuery = useModelCardQuery();
  const defaultCost =
    modelCardQuery.data?.metadata.default_review_cost ?? DEFAULT_REVIEW_COST;

  const [userCost, setUserCost] = useState<number | null>(null);
  const sliderCost = userCost ?? defaultCost;
  const appliedCost = useDebouncedValue(sliderCost, SLIDER_DEBOUNCE_MS);

  const [pageState, setPageState] = useState<{ cost: number; page: number }>({
    cost: appliedCost,
    page: 1,
  });
  const currentPage = pageState.cost === appliedCost ? pageState.page : 1;

  const [sortBy, setSortBy] = useState<QueueSortBy>('expected_loss');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [selectedItem, setSelectedItem] = useState<QueueItem | null>(null);

  const isWaking = useServerWaking();
  const summaryQuery = useBatchSummaryQuery(batchId, appliedCost);
  const queueQuery = useBatchQueueQuery({
    batchId,
    reviewCost: appliedCost,
    page: currentPage,
    pageSize: QUEUE_PAGE_SIZE,
    sortBy,
    order,
  });
  const exportMutation = useExportBatchMutation();

  const isExpired =
    (isApiError(summaryQuery.error) &&
      summaryQuery.error.code === 'batch_not_found') ||
    (isApiError(queueQuery.error) &&
      queueQuery.error.code === 'batch_not_found') ||
    (isApiError(exportMutation.error) &&
      exportMutation.error.code === 'batch_not_found');

  if (isExpired) {
    return <ExpiredBatchState />;
  }

  function handleSortChange(column: QueueSortBy): void {
    if (sortBy === column) {
      setOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(column);
      setOrder(column === 'row_id' ? 'asc' : 'desc');
    }
    setPageState({ cost: appliedCost, page: 1 });
  }

  function handlePageChange(nextPage: number): void {
    setPageState({ cost: appliedCost, page: nextPage });
  }

  function handleExport(): void {
    exportMutation.mutate(
      { batchId, reviewCost: appliedCost },
      {
        onSuccess: ({ blob, filename }) => {
          triggerBlobDownload(blob, filename);
        },
      },
    );
  }

  const summary = summaryQuery.data;
  const queue = queueQuery.data;
  const showActualClass =
    (summary !== undefined && summary.realized !== null) ||
    Boolean(queue?.items.some((item) => item.actual_class !== null));
  const isUpdating = summaryQuery.isFetching || queueQuery.isFetching;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            New upload
          </Link>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
            {batchMeta?.filename ?? 'Batch review queue'}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-slate-500">
            <span>Batch {batchId}</span>
            {batchMeta ? (
              <span>Expires {formatUtcDateTime(batchMeta.expires_at)}</span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          data-testid="export-csv-button"
          onClick={handleExport}
          disabled={exportMutation.isPending || summary?.flagged_count === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-2xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Download className="h-4 w-4 text-slate-600" aria-hidden="true" />
          {exportMutation.isPending ? 'Exporting CSV...' : 'Export flagged CSV'}
        </button>
      </div>

      {exportMutation.error ? (
        <ErrorBlock
          title="Export failed"
          message={exportMutation.error.message}
        />
      ) : null}

      <ReviewCostSlider
        value={sliderCost}
        appliedValue={appliedCost}
        isUpdating={isUpdating}
        onChange={setUserCost}
      />

      {summaryQuery.isPending ? (
        <LoadingBlock
          label="Loading batch cost summary..."
          isWaking={isWaking}
          rows={3}
        />
      ) : summaryQuery.error ? (
        <ErrorBlock
          title="Could not load batch summary"
          message={summaryQuery.error.message}
          action={
            <button
              type="button"
              onClick={() => void summaryQuery.refetch()}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Retry
            </button>
          }
        />
      ) : summary ? (
        <SummarySection
          summary={summary}
          isStale={summaryQuery.isPlaceholderData && summaryQuery.isFetching}
        />
      ) : null}

      {queueQuery.isPending ? (
        <LoadingBlock
          label="Loading flagged transactions..."
          isWaking={isWaking}
          rows={6}
        />
      ) : queueQuery.error ? (
        <ErrorBlock
          title="Could not load review queue"
          message={queueQuery.error.message}
          action={
            <button
              type="button"
              onClick={() => void queueQuery.refetch()}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Retry
            </button>
          }
        />
      ) : queue ? (
        <QueueTable
          queue={queue}
          sortBy={sortBy}
          order={order}
          showActualClass={showActualClass}
          isStale={queueQuery.isPlaceholderData && queueQuery.isFetching}
          onSortChange={handleSortChange}
          onPageChange={handlePageChange}
          onSelectRow={setSelectedItem}
        />
      ) : null}

      <RowDetailDrawer
        item={selectedItem}
        reviewCost={appliedCost}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
