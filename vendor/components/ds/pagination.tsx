import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getVisiblePages,
  pageRange,
  TABLE_PAGE_SIZE_OPTIONS,
  totalPages,
  type TablePageSize,
} from '@/lib/table/pagination';
import { cn } from '@/lib/cn';

const navBtnClass =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface text-foreground transition-colors hover:border-primary/25 hover:bg-primary-soft disabled:pointer-events-none disabled:opacity-40';

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS,
  className,
  compact = false,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: TablePageSize) => void;
  pageSizeOptions?: readonly number[];
  className?: string;
  compact?: boolean;
}) {
  const pages = totalPages(total, pageSize);
  const safePage = Math.min(page, pages);
  const visible = getVisiblePages(safePage, pages);
  const { start, end } = pageRange(safePage, pageSize, total);

  return (
    <div
      className={cn(
        'flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
        className
      )}
    >
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {total === 0 ? 'No results' : `Showing ${start}–${end} of ${total}`}
      </span>

      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
        {onPageSizeChange ? (
          <label className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value) as TablePageSize)}
              className="h-8 min-w-[4rem] rounded-md border border-border-subtle bg-surface px-2 text-xs font-medium text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <div className="inline-flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            aria-label="Previous page"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            className={navBtnClass}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {!compact &&
            visible.map((item, index) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${index}`}
                  className="grid h-8 min-w-8 place-items-center text-xs text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-label={`Page ${item}`}
                  aria-current={item === safePage ? 'page' : undefined}
                  onClick={() => onPageChange(item)}
                  className={cn(
                    'grid h-8 min-w-8 place-items-center rounded-md text-xs font-semibold tabular-nums transition-colors',
                    item === safePage
                      ? 'bg-active text-active-foreground shadow-[0_1px_2px_oklch(0.25_0.06_145/20%)]'
                      : 'text-foreground hover:bg-active-muted hover:text-active'
                  )}
                >
                  {item}
                </button>
              )
            )}

          {compact ? (
            <span className="min-w-[3rem] px-1.5 text-center text-xs font-medium tabular-nums text-muted-foreground">
              {safePage}/{pages}
            </span>
          ) : null}

          <button
            type="button"
            aria-label="Next page"
            disabled={safePage >= pages}
            onClick={() => onPageChange(Math.min(pages, safePage + 1))}
            className={navBtnClass}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
