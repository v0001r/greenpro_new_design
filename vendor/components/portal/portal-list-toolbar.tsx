import * as React from "react";
import { Download, Filter, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PortalBreadcrumb } from "@/components/portal/portal-breadcrumb";
import { PortalSearchInput } from "@/components/portal/portal-search-input";
import { cn } from "@/lib/cn";
import {
  adminFilterButtonClassName,
  adminPrimaryButtonClassName,
  adminToolbarButtonClassName,
  filterButtonActiveClassName,
} from "@/lib/filterButtonStyles";
import { portalIos } from "@/lib/portalUiClasses";

const toolbarIconClass = "mr-1.5 h-4 w-4 shrink-0";

export type PortalListToolbarProps = {
  title: string;
  breadcrumbLabel?: string;
  subtitle?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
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
  onAdd?: () => void;
  addLabel?: string;
  showAdd?: boolean;
  toolbarExtra?: React.ReactNode;
};

export function PortalListToolbar({
  title,
  breadcrumbLabel,
  subtitle,
  search = "",
  onSearchChange,
  searchPlaceholder = "Search...",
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
  onAdd,
  addLabel = "Add",
  showAdd = false,
  toolbarExtra,
}: PortalListToolbarProps) {
  const filtersHighlighted = filtersActive || filtersOpen || activeFilterCount > 0;

  return (
    <div className="flex flex-col gap-2 border-b border-black/[0.06] bg-white px-5 py-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className={portalIos.largeTitle}>{title}</h1>
          {breadcrumbLabel ? (
            <PortalBreadcrumb label={breadcrumbLabel} className="shrink-0 px-0" />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 md:justify-end">
          {showSearch && onSearchChange ? (
            <PortalSearchInput
              value={search}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              className="w-full sm:w-auto sm:min-w-[14rem] sm:max-w-md"
            />
          ) : null}

          {toolbarExtra}

          {showFilters && onFiltersClick ? (
            <Button
              ref={filtersButtonRef}
              type="button"
              variant="ghost"
              onClick={onFiltersClick}
              className={cn(
                filtersHighlighted ? filterButtonActiveClassName : adminFilterButtonClassName
              )}
            >
              <Filter className={cn(toolbarIconClass, filtersHighlighted && "text-[#15803D]")} />
              Filters
              {activeFilterCount > 0 ? (
                <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#15803D] px-1 text-[11px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </Button>
          ) : null}

          {showExport && onExport ? (
            <Button type="button" variant="ghost" className={adminToolbarButtonClassName} onClick={onExport}>
              <Download className={toolbarIconClass} />
              {exportLabel}
            </Button>
          ) : null}

          {showAdd && onAdd ? (
            <Button type="button" className={adminPrimaryButtonClassName} onClick={onAdd}>
              <Plus className="mr-1.5 h-4 w-4" />
              {addLabel}
            </Button>
          ) : null}
        </div>
      </div>

      {subtitle ? <p className={portalIos.footnote}>{subtitle}</p> : null}
    </div>
  );
}
