"use client";

import { cn } from "@/lib/cn";

type PortalPaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
  /** Max numbered page buttons shown at once (default 5). */
  maxVisible?: number;
};

export function getPaginationPageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible = 5
): number[] {
  const safeTotal = Math.max(1, totalPages);
  const count = Math.min(maxVisible, safeTotal);
  return Array.from({ length: count }, (_, i) => {
    if (safeTotal <= maxVisible) return i + 1;
    if (currentPage <= 3) return i + 1;
    if (currentPage >= safeTotal - 2) return safeTotal - maxVisible + 1 + i;
    return currentPage - 2 + i;
  });
}

const navButtonClass =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2F2F7] text-[17px] font-semibold leading-none text-[#8E8E93] transition-colors hover:bg-[#E5E5EA] hover:text-[#1C1C1E] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-gray-800 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-gray-300";

function pageButtonClass(active: boolean) {
  return cn(
    "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-[13px] font-semibold tabular-nums transition-colors",
    active
      ? "bg-[#28a745] text-white dark:bg-[#218838]"
      : "bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
  );
}

export function PortalPagination({
  currentPage,
  totalPages,
  onPageChange,
  disabled = false,
  className,
  maxVisible = 5,
}: PortalPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages);
  const pageNumbers = getPaginationPageNumbers(safeCurrentPage, safeTotalPages, maxVisible);
  const isDisabled = disabled;

  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-1.5",
        isDisabled && "pointer-events-none opacity-50",
        className
      )}
    >
      <button
        type="button"
        onClick={() => onPageChange(1)}
        disabled={isDisabled || safeCurrentPage <= 1}
        className={navButtonClass}
        aria-label="First page"
      >
        «
      </button>
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
        disabled={isDisabled || safeCurrentPage <= 1}
        className={navButtonClass}
        aria-label="Previous page"
      >
        ‹
      </button>

      {pageNumbers.map((pageNum) => {
        const isActive = safeCurrentPage === pageNum;
        return (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            disabled={isDisabled}
            className={pageButtonClass(isActive)}
            aria-label={`Page ${pageNum}`}
            aria-current={isActive ? "page" : undefined}
          >
            {pageNum}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onPageChange(Math.min(safeTotalPages, safeCurrentPage + 1))}
        disabled={isDisabled || safeCurrentPage >= safeTotalPages}
        className={navButtonClass}
        aria-label="Next page"
      >
        ›
      </button>
      <button
        type="button"
        onClick={() => onPageChange(safeTotalPages)}
        disabled={isDisabled || safeCurrentPage >= safeTotalPages}
        className={navButtonClass}
        aria-label="Last page"
      >
        »
      </button>
    </div>
  );
}

export function portalListSummary(startIndex: number, pageItemCount: number, totalItems: number) {
  const showing = totalItems === 0 ? 0 : Math.min(startIndex + pageItemCount, totalItems);
  return `Showing ${showing} of ${totalItems} entries`;
}
