'use client';

import * as React from 'react';
import { ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import { Button } from './Button';
import { Tooltip } from './Tooltip';

export type SortDirection = 'asc' | 'desc' | null;

export type DataTableColumn<T> = {
  header: string;
  accessor: keyof T;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  /** Tailwind width classes e.g. "w-40" */
  widthClassName?: string;
  sortable?: boolean;
  /** Optional cell alignment */
  align?: 'left' | 'center' | 'right';
  /** Optional class appended to this column's <td> */
  cellClassName?: string;
  /** Optional class appended to this column's <th> */
  headerClassName?: string;
};

export type DataTableAction<T> = {
  label: string;
  onClick: (row: T) => void;
  icon: React.ReactNode;
  /** Optional classes for the action icon button (e.g. red delete styling). */
  buttonClassName?: string;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string | number;
  /** If provided, used for sorting UI state */
  sortColumn?: keyof T | null;
  sortDirection?: SortDirection;
  /** If provided, called when a sortable header is clicked */
  onSortChange?: (next: { column: keyof T | null; direction: SortDirection }) => void;
  actions?: DataTableAction<T>[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  emptyLabel?: string;
  /** Optional class appended to the outer container */
  containerClassName?: string;
  /** Optional override for Actions column width classes */
  actionsColumnClassName?: string;
  /** Loading state */
  loading?: boolean;
  skeletonRowCount?: number;
  /** Table min-width classes */
  tableClassName?: string;
  /** Optional class override for the header <tr> */
  headerRowClassName?: string;
};

function alignClass(align: 'left' | 'center' | 'right' | undefined) {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr className="border-b border-gray-100 last:border-0">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-3.5 w-full animate-pulse rounded bg-gray-200/70" />
        </td>
      ))}
    </tr>
  );
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  sortColumn = null,
  sortDirection = null,
  onSortChange,
  actions,
  onEdit,
  onDelete,
  emptyLabel = 'No data available',
  containerClassName,
  actionsColumnClassName,
  loading,
  skeletonRowCount = 6,
  tableClassName = 'min-w-[980px]',
  headerRowClassName,
}: DataTableProps<T>) {
  const [hoveredRowKey, setHoveredRowKey] = React.useState<string | number | null>(null);
  const hasActions = !!actions?.length || !!onEdit || !!onDelete;
  const actionsColClass = actionsColumnClassName ?? 'w-32';

  const handleSort = (accessor: keyof T, sortable?: boolean) => {
    if (!sortable) return;
    if (!onSortChange) return;

    if (sortColumn === accessor) {
      if (sortDirection === 'asc') {
        onSortChange({ column: accessor, direction: 'desc' });
      } else if (sortDirection === 'desc') {
        onSortChange({ column: null, direction: null });
      } else {
        onSortChange({ column: accessor, direction: 'asc' });
      }
      return;
    }

    onSortChange({ column: accessor, direction: 'asc' });
  };

  return (
    <div
      className={`w-full overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm ${containerClassName ?? ''}`}
    >
      <table className={`w-full table-fixed ${tableClassName}`}>
        <thead>
          <tr className={headerRowClassName ?? 'border-b bg-gray-50 border-gray-200'}>
            {columns.map((column, idx) => {
              const isSorted = sortColumn === column.accessor && !!sortDirection;
              return (
                <th
                  key={idx}
                  className={`${column.widthClassName ?? ''} ${
                    column.sortable && onSortChange ? 'cursor-pointer select-none' : ''
                  } px-4 py-3 text-left text-sm font-semibold text-gray-600 ${alignClass(column.align)} ${column.headerClassName ?? ''}`}
                  onClick={
                    column.sortable && onSortChange
                      ? () => handleSort(column.accessor, column.sortable)
                      : undefined
                  }
                >
                  {column.sortable && onSortChange ? (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <span>{column.header}</span>
                      <span className="inline-flex shrink-0 text-gray-500" aria-hidden>
                        {isSorted && sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </span>
                    </span>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}

            {hasActions ? (
              <th
                className={`${actionsColClass} px-4 py-3 text-center text-sm font-semibold lowercase first-letter:uppercase text-gray-600`}
              >
                actions
              </th>
            ) : null}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: skeletonRowCount }).map((_, i) => (
              <SkeletonRow key={i} cols={columns.length + (hasActions ? 1 : 0)} />
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (hasActions ? 1 : 0)}
                className="p-12 text-center text-sm text-gray-500"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            data.map((row) => {
              const rowKey = getRowKey(row);
              return (
                <tr
                  key={rowKey}
                  onMouseEnter={() => setHoveredRowKey(rowKey)}
                  onMouseLeave={() => setHoveredRowKey(null)}
                  className="group border-b border-gray-100 transition-colors last:border-0 hover:bg-[#15803D]/5"
                >
                  {columns.map((column, idx) => (
                    <td
                      key={idx}
                      className={`px-4 py-3 text-sm text-gray-700 ${alignClass(column.align)} ${column.cellClassName ?? ''}`}
                    >
                      {column.render ? column.render(row[column.accessor], row) : String(row[column.accessor] ?? '')}
                    </td>
                  ))}

                  {hasActions ? (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                        {actions?.map((action, idx) => (
                          <Tooltip key={idx} content={action.label} side="bottom">
                            <Button
                              variant="icon"
                              className={
                                action.buttonClassName ??
                                (action.label === 'Delete'
                                  ? 'group h-10 w-10 text-red-600 hover:bg-red-50 hover:text-red-700'
                                  : 'group h-10 w-10 text-gray-500 hover:bg-gray-100 hover:text-gray-700')
                              }
                              onClick={() => action.onClick(row)}
                              aria-label={action.label}
                            >
                              {action.icon}
                            </Button>
                          </Tooltip>
                        ))}
                        {onEdit ? (
                          <Tooltip content="Edit" side="bottom">
                            <Button
                              variant="icon"
                              className="h-10 w-10 text-gray-500 hover:bg-gray-100 hover:text-[#15803D]"
                              onClick={() => onEdit(row)}
                              aria-label="Edit"
                            >
                              <Pencil className="h-5 w-5" />
                            </Button>
                          </Tooltip>
                        ) : null}
                        {onDelete ? (
                          <Tooltip content="Delete" side="bottom">
                            <Button
                              variant="icon"
                              className="h-10 w-10 text-gray-500 hover:bg-gray-100 hover:text-red-500"
                              onClick={() => onDelete(row)}
                              aria-label="Delete"
                            >
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          </Tooltip>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

