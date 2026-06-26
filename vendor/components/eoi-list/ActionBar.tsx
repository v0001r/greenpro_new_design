"use client";

import { Download, Search } from "lucide-react";
import { FilterToggleButton } from "@/components/ds/filter-panel";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";

type Props = {
  searchValue: string;
  searchPlaceholder?: string;
  onSearchChange: (v: string) => void;
  onToggleFilters: () => void;
  filtersOpen: boolean;
  filtersActive: boolean;
  activeFilterCount?: number;
  showFiltersButton?: boolean;
  onBulkEdit?: () => void;
  exportDisabled?: boolean;
  exportLoading?: boolean;
  onExport: () => void;
};

export default function ActionBar({
  searchValue,
  searchPlaceholder = "Search by EOI Number, Product Name, Category Name",
  onSearchChange,
  onToggleFilters,
  filtersOpen,
  filtersActive,
  activeFilterCount = 0,
  showFiltersButton = true,
  onBulkEdit,
  exportDisabled,
  exportLoading,
  onExport,
}: Props) {
  const filterCount = activeFilterCount > 0 ? activeFilterCount : filtersActive ? 1 : 0;

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
      <div className="relative min-w-[12rem] flex-1 sm:max-w-xs" role="search">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className={cn(motion.input, "pl-9")}
        />
      </div>

      {showFiltersButton ? (
        <FilterToggleButton
          active={filtersOpen || filtersActive}
          count={filterCount}
          onClick={onToggleFilters}
        />
      ) : null}

      {onBulkEdit ? (
        <button type="button" onClick={onBulkEdit} className={motion.btnOutline}>
          Bulk Edit Actions
        </button>
      ) : null}

      <button
        type="button"
        disabled={exportDisabled || exportLoading}
        onClick={onExport}
        className={motion.btnPrimary}
      >
        <Download className="h-4 w-4 shrink-0" />
        {exportLoading ? "Exporting…" : "Export"}
      </button>
    </div>
  );
}
