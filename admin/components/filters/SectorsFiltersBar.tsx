"use client";

import { useEffect, useState } from "react";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";

export type SectorsFilters = {
  resourceType: string[];
  status: ("active" | "inactive")[];
};

const EMPTY_FILTERS: SectorsFilters = {
  resourceType: [],
  status: [],
};

type Option = { value: string; label: string };

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function normalizeFilters(input: SectorsFilters): SectorsFilters {
  return {
    resourceType: toStringArray(input.resourceType),
    status: toStringArray(input.status).filter(
      (v): v is "active" | "inactive" => v === "active" || v === "inactive"
    ),
  };
}

type Props = {
  appliedFilters: SectorsFilters;
  onApply: (next: SectorsFilters) => void;
  onReset: () => void;
  resourceTypeOptions: Option[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  applyPending?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function SectorsFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  resourceTypeOptions,
  title = "Filter sectors",
  description = "Narrow by resource type or status.",
  open: openProp,
  onOpenChange,
  showButton = true,
  applyPending = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<SectorsFilters>(normalizeFilters(appliedFilters));
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (openProp) setDraft(normalizeFilters(appliedFilters));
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
      isActive={activeFilterCount > 0}
      title={title}
      description={description}
      onClear={handleReset}
      onApply={() => void handleApply()}
      applyPending={isApplying || applyPending}
    >
      <FilterGrid>
        <FilterField label="Resource Type">
          <MultiSelectFilter
            className="w-full min-w-0"
            label="Select resource types"
            values={draft.resourceType}
            onChange={(values) => setDraft((prev) => ({ ...prev, resourceType: values }))}
            options={resourceTypeOptions}
            showSelectAll
            searchable
            searchPlaceholder="Search resource type..."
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

export { EMPTY_FILTERS as EMPTY_SECTORS_FILTERS };
