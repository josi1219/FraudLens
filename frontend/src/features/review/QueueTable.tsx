import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  QueueItem,
  QueuePage,
  QueueSortBy,
  SortOrder,
} from '../../api/types';
import {
  formatElapsedTime,
  formatInteger,
  formatMoney,
  formatProbability,
  formatSignedNumber,
} from '../../lib/format';

interface QueueTableProps {
  queue: QueuePage;
  sortBy: QueueSortBy;
  order: SortOrder;
  showActualClass: boolean;
  isStale: boolean;
  onSortChange: (column: QueueSortBy) => void;
  onPageChange: (nextPage: number) => void;
  onSelectRow: (item: QueueItem) => void;
}

interface SortHeaderProps {
  column: QueueSortBy;
  label: string;
  activeSortBy: QueueSortBy;
  order: SortOrder;
  align?: 'left' | 'right';
  onSortChange: (column: QueueSortBy) => void;
}

function SortHeader({
  column,
  label,
  activeSortBy,
  order,
  align = 'left',
  onSortChange,
}: SortHeaderProps) {
  const isActive = activeSortBy === column;
  const ariaSort = isActive
    ? order === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none';

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={`px-3.5 py-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={() => onSortChange(column)}
        className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
          isActive ? 'text-slate-900' : 'text-slate-500'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          order === 'asc' ? (
            <ArrowUp className="h-3 w-3 text-indigo-600" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3 w-3 text-indigo-600" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}

function ActualClassBadge({ actualClass }: { actualClass: 0 | 1 | null }) {
  if (actualClass === 1) {
    return (
      <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
        Fraud
      </span>
    );
  }
  if (actualClass === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
        Legit
      </span>
    );
  }
  return <span className="text-xs text-slate-400">—</span>;
}

export function QueueTable({
  queue,
  sortBy,
  order,
  showActualClass,
  isStale,
  onSortChange,
  onPageChange,
  onSelectRow,
}: QueueTableProps) {
  if (queue.total === 0) {
    return (
      <section
        data-testid="empty-queue"
        className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-2xs"
      >
        <h2 className="text-base font-semibold text-slate-900">
          No transactions flagged at {formatMoney(queue.review_cost)}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Every transaction in this batch has expected fraud loss below{' '}
          {formatMoney(queue.review_cost)}, so skipping manual review is
          cost-optimal. Lower the review cost slider to inspect lower-risk
          transactions.
        </p>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(queue.total / queue.page_size));
  const rangeStart = (queue.page - 1) * queue.page_size + 1;
  const rangeEnd = Math.min(queue.total, rangeStart + queue.items.length - 1);

  return (
    <section
      aria-label="Flagged transactions queue"
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-opacity ${
        isStale ? 'opacity-75' : 'opacity-100'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Flagged review queue
          </h2>
          <p className="text-xs text-slate-500">
            Select any row to inspect its top 5 TreeSHAP log-odds contributions.
          </p>
        </div>
        <p className="font-mono text-xs text-slate-600 tabular-nums">
          {formatInteger(rangeStart)}–{formatInteger(rangeEnd)} of{' '}
          {formatInteger(queue.total)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <SortHeader
                column="row_id"
                label="Row"
                activeSortBy={sortBy}
                order={order}
                onSortChange={onSortChange}
              />
              <SortHeader
                column="time"
                label="Time"
                activeSortBy={sortBy}
                order={order}
                onSortChange={onSortChange}
              />
              <SortHeader
                column="amount"
                label="Amount"
                activeSortBy={sortBy}
                order={order}
                align="right"
                onSortChange={onSortChange}
              />
              <SortHeader
                column="fraud_probability"
                label="Fraud prob."
                activeSortBy={sortBy}
                order={order}
                align="right"
                onSortChange={onSortChange}
              />
              <SortHeader
                column="expected_loss"
                label="Expected loss"
                activeSortBy={sortBy}
                order={order}
                align="right"
                onSortChange={onSortChange}
              />
              <th
                scope="col"
                className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-wider text-slate-500 uppercase"
              >
                Top reasons (log-odds)
              </th>
              {showActualClass ? (
                <th
                  scope="col"
                  className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-wider text-slate-500 uppercase"
                >
                  Actual
                </th>
              ) : null}
              <th scope="col" className="sr-only">
                Inspect
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 bg-white">
            {queue.items.map((item) => (
              <tr
                key={item.row_id}
                onClick={() => onSelectRow(item)}
                className="cursor-pointer transition-colors hover:bg-slate-50"
              >
                <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectRow(item);
                    }}
                    aria-label={`Inspect row ${item.row_id}`}
                    className="rounded px-1 py-0.5 text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    #{item.row_id}
                  </button>
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-slate-600 tabular-nums">
                  {formatElapsedTime(item.time)}
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs text-slate-900 tabular-nums">
                  {formatMoney(item.amount)}
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs text-slate-900 tabular-nums">
                  {formatProbability(item.fraud_probability)}
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {formatMoney(item.expected_loss)}
                </td>
                <td className="px-3.5 py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {item.top_reasons.slice(0, 3).map((reason) => {
                      const pushesFraud = reason.contribution >= 0;
                      return (
                        <span
                          key={reason.feature}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                            pushesFraud
                              ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80'
                              : 'bg-sky-50 text-sky-800 ring-1 ring-sky-200/80'
                          }`}
                        >
                          <span>{reason.feature}</span>
                          <span>{formatSignedNumber(reason.contribution)}</span>
                        </span>
                      );
                    })}
                  </div>
                </td>
                {showActualClass ? (
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <ActualClassBadge actualClass={item.actual_class} />
                  </td>
                ) : null}
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right text-xs text-slate-400">
                  Details
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
        <span className="font-mono tabular-nums">
          Page {queue.page} of {totalPages}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(queue.page - 1)}
            disabled={queue.page <= 1}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => onPageChange(queue.page + 1)}
            disabled={queue.page >= totalPages}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
