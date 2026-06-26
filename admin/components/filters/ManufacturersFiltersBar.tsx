"use client";

import { useEffect, useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  MultiSelectFilter,
  type MultiSelectFilterOption,
} from "@/components/ui/filters/MultiSelectFilter";

export type ManufacturersFilters = {
  manufacturerId: string;
  initial: string;
  name: string;
  /** `active` | `inactive`; empty or both = omit `status` query */
  vendorStatus: string[];
};

const EMPTY_FILTERS: ManufacturersFilters = {
  manufacturerId: "",
  initial: "",
  name: "",
  vendorStatus: [],
};

const VENDOR_STATUS_OPTIONS: MultiSelectFilterOption[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

type Props = {
  appliedFilters: ManufacturersFilters;
  onApply: (next: ManufacturersFilters) => void | Promise<void>;
  onReset: () => void;
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  applyPending?: boolean;
  filtersActive?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function ManufacturersFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  title = "Filter manufacturers",
  description = "Narrow by manufacturer ID, initial, name, or status.",
  open: openProp,
  onOpenChange,
  showButton = true,
  applyPending = false,
  filtersActive = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<ManufacturersFilters>(appliedFilters);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (openProp) {
      setDraft(appliedFilters);
    }
  }, [openProp, appliedFilters]);

  const handleApply = async () => {
    if (isApplying || applyPending) return;
    setIsApplying(true);
    try {
      await Promise.resolve(onApply({ ...draft }));
      onOpenChange?.(false);
    } finally {
      setIsApplying(false);
    }
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTERS);
    onReset();
    onOpenChange?.(false);
  };

  const inputClassName =
    "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";

  const filterFields = (
    <FilterGrid>
      <FilterField label="Manufacturer ID">
        <input
          id="mfg-filter-id"
          value={draft.manufacturerId}
          onChange={(e) => setDraft((prev) => ({ ...prev, manufacturerId: e.target.value }))}
          placeholder="Enter manufacturer ID"
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="Initial">
        <input
          id="mfg-filter-initial"
          value={draft.initial}
          onChange={(e) => setDraft((prev) => ({ ...prev, initial: e.target.value }))}
          placeholder="Enter initial"
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="Name">
        <input
          id="mfg-filter-name"
          value={draft.name}
          onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Enter manufacturer name"
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="Status">
        <MultiSelectFilter
          className="w-full min-w-0"
          label="Status"
          placeholder="Select status"
          values={draft.vendorStatus}
          onChange={(values) =>
            setDraft((prev) => ({
              ...prev,
              vendorStatus: values.filter((v) => v === "active" || v === "inactive"),
            }))
          }
          options={VENDOR_STATUS_OPTIONS}
          showSelectAll
          searchable
          searchPlaceholder="Search status..."
          minWidthClassName="min-w-0"
          dropdownWidthClassName="w-full min-w-[280px]"
        />
      </FilterField>
    </FilterGrid>
  );

  return (
    <>
      {showButton ? (
        <AdminFilterShell
          showButton
          open={openProp}
          onOpenChange={onOpenChange}
          activeFilterCount={activeFilterCount}
          isActive={activeFilterCount > 0 || !!openProp || filtersActive}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      <AdminFilterShell
        showButton={false}
        open={openProp}
        onOpenChange={onOpenChange}
        activeFilterCount={activeFilterCount}
        isActive={activeFilterCount > 0 || !!openProp || filtersActive}
        title={title}
        description={description}
        onClear={handleReset}
        onApply={() => void handleApply()}
        applyPending={isApplying || applyPending}
      >
        {filterFields}
      </AdminFilterShell>
    </>
  );
}

export { EMPTY_FILTERS as EMPTY_MANUFACTURERS_FILTERS };
