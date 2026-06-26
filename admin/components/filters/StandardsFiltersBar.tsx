"use client";

import { useEffect, useState } from "react";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";

export type StandardsFilters = {
  standardType: string[];
  status: ("active" | "inactive")[];
};

const EMPTY_FILTERS: StandardsFilters = {
  standardType: [],
  status: [],
};

type Option = { value: string; label: string };

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function normalizeFilters(input: StandardsFilters): StandardsFilters {
  return {
    standardType: toStringArray(input.standardType),
    status: toStringArray(input.status).filter(
      (v): v is "active" | "inactive" => v === "active" || v === "inactive"
    ),
  };
}

type Props = {
  /** Last applied filters — used to seed the panel when it opens */
  appliedFilters: StandardsFilters;
  onApply: (next: StandardsFilters) => void | Promise<void>;
  onReset: () => void;
  standardTypeOptions: Option[];
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  applyPending?: boolean;
  /** Highlights the Filters button when any filter is active (panel may be closed). */
  filtersActive?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function StandardsFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  standardTypeOptions,
  title = "Filter standards",
  open: openProp,
  onOpenChange,
  showButton = true,
  applyPending = false,
  filtersActive = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<StandardsFilters>(normalizeFilters(appliedFilters));
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (openProp) {
      setDraft(normalizeFilters(appliedFilters));
    }
  }, [openProp, appliedFilters]);

  const handleReset = () => {
    setDraft(EMPTY_FILTERS);
    onReset();
    onOpenChange?.(false);
  };

  const handleApply = async () => {
    if (isApplying || applyPending) return;
    setIsApplying(true);
    try {
      await Promise.resolve(onApply(normalizeFilters(draft)));
      onOpenChange?.(false);
    } finally {
      setIsApplying(false);
    }
  };

  const typeOpts = standardTypeOptions;
  const statusOpts: Option[] = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  return (
    <AdminFilterShell
      showButton={showButton}
      open={openProp}
      onOpenChange={onOpenChange}
      activeFilterCount={activeFilterCount}
      isActive={activeFilterCount > 0 || filtersActive}
      title={title}
      onClear={handleReset}
      onApply={() => void handleApply()}
      applyPending={isApplying || applyPending}
    >
      <FilterGrid>
        <FilterField label="Standard Type">
          <MultiSelectFilter
            className="w-full min-w-0"
            label="Select standard type"
            values={draft.standardType}
            onChange={(values) =>
              setDraft((prev) => ({ ...prev, standardType: values }))
            }
            options={typeOpts}
            showSelectAll
            searchable
            searchPlaceholder="Search standard type..."
            dropdownWidthClassName="w-full min-w-[280px]"
            minWidthClassName="min-w-0"
          />
        </FilterField>

        <FilterField label="Status">
          <MultiSelectFilter
            className="w-full min-w-0"
            label="Select status"
            values={draft.status}
            onChange={(values) =>
              setDraft((prev) => ({
                ...prev,
                status: values.filter(
                  (v): v is "active" | "inactive" => v === "active" || v === "inactive"
                ),
              }))
            }
            options={statusOpts}
            showSelectAll
            searchable
            searchPlaceholder="Search status..."
            dropdownWidthClassName="w-full min-w-[240px]"
            minWidthClassName="min-w-0"
          />
        </FilterField>
      </FilterGrid>
    </AdminFilterShell>
  );
}

export { EMPTY_FILTERS as EMPTY_STANDARDS_FILTERS };
