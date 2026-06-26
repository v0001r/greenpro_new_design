"use client";

import { useEffect, useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";

export type TeamManagementFilters = {
  designation: string[];
  status: ("active" | "inactive")[];
};

const STATUS_OPTIONS: { value: "active" | "inactive"; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const EMPTY_FILTERS: TeamManagementFilters = {
  designation: [],
  status: [],
};

type Props = {
  appliedFilters: TeamManagementFilters;
  onApply: (next: TeamManagementFilters) => void;
  onReset: () => void;
  designationOptions: { value: string; label: string }[];
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  applyPending?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function TeamManagementFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  designationOptions,
  title = "Filter team members",
  open: openProp,
  onOpenChange,
  showButton = true,
  applyPending = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<TeamManagementFilters>(appliedFilters);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (openProp) {
      setDraft(appliedFilters);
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
      await Promise.resolve(onApply(draft));
      onOpenChange?.(false);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <AdminFilterShell
      showButton={showButton}
      open={openProp}
      onOpenChange={onOpenChange}
      activeFilterCount={activeFilterCount}
      isActive={activeFilterCount > 0}
      title={title}
      onClear={handleReset}
      onApply={() => void handleApply()}
      applyPending={isApplying || applyPending}
    >
      <FilterGrid>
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
            options={STATUS_OPTIONS}
            showSelectAll
            searchable
            searchPlaceholder="Search status..."
            dropdownWidthClassName="w-full min-w-[240px]"
            minWidthClassName="min-w-0"
          />
        </FilterField>

        <FilterField label="Designation">
          <MultiSelectFilter
            className="w-full min-w-0"
            label="Select designation"
            values={draft.designation}
            onChange={(values) => setDraft((prev) => ({ ...prev, designation: values }))}
            options={designationOptions}
            showSelectAll
            searchable
            searchPlaceholder="Search designation..."
            dropdownWidthClassName="w-full min-w-[280px]"
            minWidthClassName="min-w-0"
          />
        </FilterField>
      </FilterGrid>
    </AdminFilterShell>
  );
}

export { EMPTY_FILTERS as EMPTY_TEAM_FILTERS };
