"use client";

import { cn } from "@/lib/cn";

type PortalPaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
};

function getPaginationPageNumbers(currentPage: number, totalPages: number, maxVisible = 5): number[] {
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
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2F2F7] text-[17px] font-semibold leading-none text-[#8E8E93] transition-colors hover:bg-[#E5E5EA] hover:text-[#1C1C1E] disabled:cursor-not-allowed disabled:opacity-40";

function pageButtonClass(active: boolean) {
  return cn(
    "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-[13px] font-semibold tabular-nums transition-colors",
    active ? "bg-[#15803D] text-white" : "bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA]"
  );
}

export function PortalPagination({
  currentPage,
  totalPages,
  onPageChange,
  disabled = false,
  className,
}: PortalPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages);
  const pageNumbers = getPaginationPageNumbers(safeCurrentPage, safeTotalPages);

  return (
    <div className={cn("flex shrink-0 items-center gap-1.5", disabled && "pointer-events-none opacity-50", className)}>
      <button type="button" onClick={() => onPageChange(1)} disabled={disabled || safeCurrentPage <= 1} className={navButtonClass} aria-label="First page">«</button>
      <button type="button" onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))} disabled={disabled || safeCurrentPage <= 1} className={navButtonClass} aria-label="Previous page">‹</button>
      {pageNumbers.map((pageNum) => (
        <button key={pageNum} type="button" onClick={() => onPageChange(pageNum)} disabled={disabled} className={pageButtonClass(safeCurrentPage === pageNum)} aria-label={`Page ${pageNum}`}>
          {pageNum}
        </button>
      ))}
      <button type="button" onClick={() => onPageChange(Math.min(safeTotalPages, safeCurrentPage + 1))} disabled={disabled || safeCurrentPage >= safeTotalPages} className={navButtonClass} aria-label="Next page">›</button>
      <button type="button" onClick={() => onPageChange(safeTotalPages)} disabled={disabled || safeCurrentPage >= safeTotalPages} className={navButtonClass} aria-label="Last page">»</button>
    </div>
  );
}
