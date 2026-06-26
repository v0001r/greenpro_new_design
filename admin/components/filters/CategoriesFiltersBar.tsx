"use client";

import { useEffect, useState } from "react";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import { RAW_MATERIALS_OPTIONS } from "@/components/category/AddCategoryDrawer";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";

export type CategoriesFilters = {
  sectors: string[];
  status: ("active" | "inactive")[];
  rawMaterialForms: string[];
};

const EMPTY_FILTERS: CategoriesFilters = {
  sectors: [],
  status: [],
  rawMaterialForms: [],
};

type Option = { value: string; label: string };

type Props = {
  /** Currently applied filters — used to seed the panel when it opens */
  appliedFilters: CategoriesFilters;
  onApply: (next: CategoriesFilters) => void;
  onReset: () => void;
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  sectorOptions?: Option[];
  applyPending?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

const STATUS_OPTIONS: Option[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export default function CategoriesFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  title = "Filter categories",
  description = "Narrow by sector, raw material form, or status.",
  open: openProp,
  onOpenChange,
  showButton = true,
  sectorOptions = [{ value: "", label: "All" }],
  applyPending = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<CategoriesFilters>(appliedFilters);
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

  const filterFields = (
    <FilterGrid>
      <FilterField label="Sector / Type">
        <MultiSelectFilter
          className="w-full min-w-0"
          label="Select sectors"
          values={draft.sectors}
          onChange={(values) => setDraft((prev) => ({ ...prev, sectors: values }))}
          options={sectorOptions.filter((o) => o.value !== "")}
          showSelectAll
          searchable
          searchPlaceholder="Search Sector"
          dropdownWidthClassName="w-full min-w-[320px]"
          minWidthClassName="min-w-0"
        />
      </FilterField>

      <FilterField label="Raw Material Forms">
        <MultiSelectFilter
          className="w-full min-w-0"
          label="Select forms"
          values={draft.rawMaterialForms}
          onChange={(values) => setDraft((prev) => ({ ...prev, rawMaterialForms: values }))}
          options={RAW_MATERIALS_OPTIONS.map((x) => ({ value: x, label: x }))}
          showSelectAll
          searchable
          searchPlaceholder="Search raw material form..."
          dropdownWidthClassName="w-full min-w-[330px]"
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
          options={STATUS_OPTIONS}
          showSelectAll
          searchable
          searchPlaceholder="Search status..."
          dropdownWidthClassName="w-full min-w-[280px]"
          minWidthClassName="min-w-0"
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
          isActive={activeFilterCount > 0}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      <AdminFilterShell
        showButton={false}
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
        {filterFields}
      </AdminFilterShell>
    </>
  );
}

export { EMPTY_FILTERS as EMPTY_CATEGORIES_FILTERS };
