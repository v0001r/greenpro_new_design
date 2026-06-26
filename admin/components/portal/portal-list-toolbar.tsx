import * as React from "react";
import { Download, Plus, Search } from "lucide-react";
import { FilterToggleButton } from "@/components/ds/filter-panel";
import { PortalBreadcrumb } from "@/components/portal/portal-breadcrumb";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";
import { portalIos } from "@/lib/portalUiClasses";

export type PortalListToolbarProps = {
  title: string;
  breadcrumbLabel?: string;
  subtitle?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchClassName?: string;
  showSearch?: boolean;
  filtersActive?: boolean;
  filtersOpen?: boolean;
  activeFilterCount?: number;
  onFiltersClick?: () => void;
  filtersButtonRef?: React.Ref<HTMLButtonElement>;
  showFilters?: boolean;
  onExport?: () => void;
  showExport?: boolean;
  exportLabel?: string;
  exportLoading?: boolean;
  onAdd?: () => void;
  addLabel?: string;
  showAdd?: boolean;
  toolbarExtra?: React.ReactNode;
  hidePageHeader?: boolean;
};

export function PortalListToolbar({
  title,
  breadcrumbLabel,
  subtitle,
  search = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  searchClassName,
  showSearch = true,
  filtersActive = false,
  filtersOpen = false,
  activeFilterCount = 0,
  onFiltersClick,
  filtersButtonRef,
  showFilters = false,
  onExport,
  showExport = true,
  exportLabel = "Export",
  exportLoading = false,
  onAdd,
  addLabel = "Add",
  showAdd = false,
  toolbarExtra,
  hidePageHeader = false,
}: PortalListToolbarProps) {
  const filtersHighlighted = filtersActive || filtersOpen || activeFilterCount > 0;
  const filterCount = activeFilterCount > 0 ? activeFilterCount : filtersActive ? 1 : 0;

  return (
    <div className="flex flex-col gap-2 border-b border-border-subtle bg-surface px-4 py-3 sm:px-5">
      <div
        className={cn(
          "flex flex-col gap-3",
          hidePageHeader
            ? "sm:flex-row sm:items-center sm:justify-end"
            : "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        {hidePageHeader ? null : (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className={portalIos.largeTitle}>{title}</h1>
            {breadcrumbLabel ? (
              <PortalBreadcrumb label={breadcrumbLabel} className="shrink-0 px-0" />
            ) : null}
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:justify-end">
          {showSearch && onSearchChange ? (
            <div
              className={cn(
                "relative min-w-[12rem] flex-1 sm:max-w-md",
                searchClassName
              )}
              role="search"
            >
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className={cn(motion.input, "pl-9")}
              />
            </div>
          ) : null}

          {toolbarExtra}

          {showFilters && onFiltersClick ? (
            <FilterToggleButton
              active={filtersHighlighted}
              count={filterCount}
              onClick={onFiltersClick}
              className={filtersButtonRef ? undefined : undefined}
            />
          ) : null}

          {showExport && onExport ? (
            <button
              type="button"
              className={cn(motion.btnOutline, "inline-flex h-9 items-center gap-2 px-3 text-sm")}
              onClick={onExport}
              disabled={exportLoading}
              data-admin-lock-exempt
            >
              <Download className="h-4 w-4 shrink-0" />
              {exportLoading ? "Exporting…" : exportLabel}
            </button>
          ) : null}

          {showAdd && onAdd ? (
            <button
              type="button"
              className={cn(motion.btnPrimary, "inline-flex h-9 items-center gap-2 px-3.5 text-sm")}
              onClick={onAdd}
            >
              <Plus className="h-4 w-4 shrink-0" />
              {addLabel}
            </button>
          ) : null}
        </div>
      </div>

      {!hidePageHeader && subtitle ? (
        <p className={portalIos.footnote}>{subtitle}</p>
      ) : null}
    </div>
  );
}
