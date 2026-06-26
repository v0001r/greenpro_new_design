import { useEffect, useMemo, useState } from "react";
import { Filter, Download, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { PortalSearchInput } from "./portal-search-input";
import {
  PortalFiltersPanel,
  type PortalFilterFieldConfig,
} from "./portal-table-filters";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  buildFilterDefaults,
  countDraftFilters,
} from "@/lib/portal-filter-utils";

interface PortalToolbarProps {
  title: string;
  subtitle?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  showFilters?: boolean;
  onFilterClick?: () => void;
  showExport?: boolean;
  exportLabel?: string;
  onExportClick?: () => void;
  filterContent?: React.ReactNode;
  filterFields?: PortalFilterFieldConfig[];
  filtersPanel?: React.ReactNode;
  activeFilterCount?: number;
  onClearFilters?: () => void;
  filtersTitle?: string;
  afterFilter?: React.ReactNode;
  betweenExportAndAdd?: React.ReactNode;
  addLabel?: string;
  onAdd?: () => void;
  afterAdd?: React.ReactNode;
  className?: string;
}

const toolbarIconClass = "mr-1.5 h-4 w-4 shrink-0";

function useFilterDraft(fields: PortalFilterFieldConfig[], open: boolean) {
  const [draft, setDraft] = useState<Record<string, string>>({});

  const fieldsSnapshot = useMemo(
    () => fields.map((f) => `${f.id}:${f.value}`).join("|"),
    [fields]
  );

  useEffect(() => {
    if (!open || fields.length === 0) return;
    setDraft(Object.fromEntries(fields.map((f) => [f.id, f.value])));
  }, [open, fieldsSnapshot, fields]);

  const draftFields = useMemo(
    () =>
      fields.map((f) => ({
        ...f,
        value: draft[f.id] ?? f.value,
        onChange: (value: string) =>
          setDraft((prev) => ({ ...prev, [f.id]: value })),
      })),
    [fields, draft]
  );

  const draftCount = useMemo(
    () => countDraftFilters(draft, fields),
    [draft, fields]
  );

  const applyDraft = () => {
    fields.forEach((f) => {
      const next = draft[f.id] ?? f.value;
      if (next !== f.value) f.onChange(next);
    });
  };

  const resetAndApply = () => {
    const defaults = buildFilterDefaults(fields);
    setDraft(defaults);
    fields.forEach((f) => f.onChange(defaults[f.id]));
  };

  return { draftFields, draftCount, applyDraft, resetAndApply };
}

function FiltersPanelShell({
  title,
  activeFilterCount,
  draftCount,
  onClearFilters,
  onApply,
  onClose,
  children,
  showDragHandle,
}: {
  title: string;
  activeFilterCount: number;
  draftCount: number;
  onClearFilters?: () => void;
  onApply: () => void;
  onClose: () => void;
  children: React.ReactNode;
  showDragHandle?: boolean;
}) {
  const selectionLabel =
    draftCount > 0
      ? `${draftCount} selected`
      : activeFilterCount > 0
        ? `${activeFilterCount} applied`
        : "Tap chips to refine results";

  return (
    <div className={cn("flex max-h-[min(85vh,680px)] flex-col", portalIos.filtersShell)}>
      {showDragHandle && (
        <div className="flex justify-center pt-2.5 pb-0">
          <div className="h-1 w-10 rounded-full bg-black/15" aria-hidden />
        </div>
      )}

      <div className={portalIos.filtersHeaderBar}>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-[0_2px_8px_rgba(21,128,61,0.3)]">
            <Filter className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className={portalIos.filtersHeader}>{title}</p>
            <p className="text-[12px] text-[#6B7280]">{selectionLabel}</p>
          </div>
        </div>
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/[0.06] bg-white text-[#8E8E93] transition-colors hover:text-[#1C1C1E]"
          onClick={onClose}
          aria-label="Close filters"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className={portalIos.filtersBody}>{children}</div>

      <div className={portalIos.filtersFooter}>
        <Button
          type="button"
          variant="ghost"
          className={portalIos.filtersResetBtn}
          onClick={() => onClearFilters?.()}
          disabled={!onClearFilters || (draftCount === 0 && activeFilterCount === 0)}
        >
          Clear
        </Button>
        <Button type="button" className={portalIos.filtersDoneBtn} onClick={onApply}>
          Done
        </Button>
      </div>
    </div>
  );
}

export function PortalToolbar({
  title,
  subtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  showFilters = true,
  onFilterClick,
  showExport = true,
  exportLabel = "Export",
  onExportClick,
  filterContent,
  filterFields,
  filtersPanel,
  activeFilterCount = 0,
  onClearFilters,
  filtersTitle = "Filters",
  afterFilter,
  betweenExportAndAdd,
  addLabel,
  onAdd,
  afterAdd,
  className,
}: PortalToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const isMobile = useIsMobile();
  const showAdd = Boolean(addLabel && onAdd);
  const hasFilterFields = Boolean(filterFields && filterFields.length > 0);
  const hasFiltersPopover = hasFilterFields || Boolean(filtersPanel);
  const hasInlineFilters = Boolean(filterContent);
  const showFiltersControl =
    hasFiltersPopover || hasInlineFilters || (showFilters && !hasFiltersPopover && !hasInlineFilters);

  const { draftFields, draftCount, applyDraft, resetAndApply } = useFilterDraft(
    filterFields ?? [],
    filtersOpen
  );

  const hasControlRow = Boolean(
    onSearchChange ||
      showFiltersControl ||
      afterFilter ||
      showExport ||
      betweenExportAndAdd ||
      showAdd ||
      afterAdd
  );

  const filtersActive = activeFilterCount > 0;

  const handleApply = () => {
    if (hasFilterFields) applyDraft();
    setFiltersOpen(false);
  };

  const handleClear = () => {
    if (hasFilterFields) resetAndApply();
    else onClearFilters?.();
  };

  const filterPanelContent = hasFilterFields ? (
    <PortalFiltersPanel fields={draftFields} />
  ) : (
    filtersPanel
  );

  const filterShell = hasFiltersPopover ? (
    <FiltersPanelShell
      title={filtersTitle}
      activeFilterCount={activeFilterCount}
      draftCount={hasFilterFields ? draftCount : activeFilterCount}
      onClearFilters={handleClear}
      onApply={handleApply}
      onClose={() => setFiltersOpen(false)}
      showDragHandle={isMobile}
    >
      {filterPanelContent}
    </FiltersPanelShell>
  ) : null;

  const filtersButton = hasFiltersPopover ? (
    <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            portalIos.btnToolbar,
            filtersActive && "border-[#15803D]/25 bg-[#DCFCE7]/40 text-[#15803D]"
          )}
        >
          <Filter className={cn(toolbarIconClass, filtersActive && "text-[#15803D]")} />
          Filters
          {filtersActive && (
            <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#15803D] px-1 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side={isMobile ? "bottom" : "right"}
        align={isMobile ? "center" : "end"}
        sideOffset={isMobile ? 10 : 12}
        collisionPadding={20}
        className={cn(
          "z-[200] overflow-hidden border border-[#15803D]/10 bg-[#FAFAFA] p-0 shadow-[0_16px_48px_rgba(0,0,0,0.12),0_0_0_1px_rgba(21,128,61,0.06)]",
          isMobile
            ? "w-[calc(100vw-1.5rem)] max-w-lg rounded-[22px]"
            : "w-[min(100vw-2rem,30rem)] rounded-[20px]"
        )}
      >
        {filterShell}
      </PopoverContent>
    </Popover>
  ) : (
    showFilters && (
      <Button
        type="button"
        variant="ghost"
        className={portalIos.btnToolbar}
        onClick={onFilterClick}
      >
        <Filter className={toolbarIconClass} />
        Filters
      </Button>
    )
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-black/[0.06] bg-white px-5 py-4 lg:flex-row lg:items-end lg:justify-between",
        className
      )}
    >
      <div className="min-w-0 shrink-0">
        <h1 className={portalIos.largeTitle}>{title}</h1>
        {subtitle && <p className={cn(portalIos.footnote, "mt-0.5")}>{subtitle}</p>}
      </div>

      {hasControlRow && (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:justify-end">
          {onSearchChange !== undefined && (
            <PortalSearchInput
              value={searchValue ?? ""}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              expandable={false}
              className="w-full sm:w-auto sm:min-w-[14rem] sm:max-w-md"
            />
          )}

          {hasInlineFilters && filterContent}

          {filtersButton}

          {afterFilter}

          {showExport && (
            <Button
              type="button"
              variant="ghost"
              className={portalIos.btnToolbar}
              onClick={onExportClick}
            >
              <Download className={toolbarIconClass} />
              {exportLabel}
            </Button>
          )}

          {betweenExportAndAdd}

          {showAdd && (
            <Button
              type="button"
              onClick={onAdd}
              className={cn(
                portalIos.btnPrimary,
                "bg-[#15803D] hover:bg-[#166534] text-white hover:text-white"
              )}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {addLabel}
            </Button>
          )}

          {afterAdd}
        </div>
      )}
    </div>
  );
}
