import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { QueueSortBy, SortOrder } from '../../api/types';

interface SortHeaderProps {
  column: QueueSortBy;
  label: string;
  activeSortBy: QueueSortBy;
  order: SortOrder;
  align?: 'left' | 'right';
  onSortChange: (column: QueueSortBy) => void;
}

export function SortHeader({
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
