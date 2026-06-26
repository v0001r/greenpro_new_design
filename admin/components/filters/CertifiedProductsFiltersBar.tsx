"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";

export type CertifiedProductsFilters = {
  category: string;
  validTillYears: string;
  fromDate: string;
  toDate: string;
  state: string;
  city: string;
  companyName: string;
};

const EMPTY_FILTERS: CertifiedProductsFilters = {
  category: "",
  validTillYears: "",
  fromDate: "",
  toDate: "",
  state: "",
  city: "",
  companyName: "",
};

type Option = { value: string; label: string };

type Props = {
  value: CertifiedProductsFilters;
  onChange: (next: CertifiedProductsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  categoryOptions: Option[];
  validTillYearsOptions: Option[];
  stateOptions: Option[];
  companyNameOptions: Option[];
  title?: string;
  description?: string;
  children?: React.ReactNode;
  /** If true, hides the "Valid Till Years" field (useful for product lists like Expired). */
  hideValidTillYears?: boolean;
  /** If true, hides the "City" field (useful for product lists like Expired). */
  hideCity?: boolean;
  /** Optional label overrides for reusing this component in different pages. */
  companyNameLabel?: string;
  fromDateLabel?: string;
  toDateLabel?: string;
  /** If true, makes the toolbar button show as active even when closed. */
  filled?: boolean;
  /** Rendered next to the Filters button (e.g. Bulk Edit Actions). */
  extraButtons?: React.ReactNode;
  /** Controlled open state; when provided, only one of filters/bulk-edit can be open. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  showPanel?: boolean;
};

export default function CertifiedProductsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  categoryOptions,
  validTillYearsOptions,
  stateOptions,
  companyNameOptions,
  title = "Filter certified products",
  description = "Narrow by category, validity, location, or company.",
  children,
  hideValidTillYears = false,
  hideCity = false,
  companyNameLabel = "Company Name",
  fromDateLabel = "From Date",
  toDateLabel = "To Date",
  filled,
  extraButtons,
  open: openProp,
  onOpenChange,
  showButton = true,
  showPanel = true,
}: Props) {
  const [openInternal, setOpenInternal] = useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) => onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const handleFieldChange = (field: keyof CertifiedProductsFilters, v: string) => {
    onChange({ ...value, [field]: v });
  };

  const handleReset = () => {
    onChange(EMPTY_FILTERS);
    onReset();
    setOpen(false);
  };

  const handleApply = () => {
    onSearch();
    setOpen(false);
  };

  const categoryOpts = [{ value: "", label: "All" }, ...categoryOptions];
  const validTillOpts = [{ value: "", label: "All" }, ...validTillYearsOptions];
  const stateOpts = [{ value: "", label: "All" }, ...stateOptions];
  const companyOpts = [{ value: "", label: "All" }, ...companyNameOptions];

  const inputSelectClass = cn(
    "w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500",
    "placeholder:text-gray-400 dark:placeholder:text-gray-500"
  );

  const filterFields = (
    <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <FilterField label="Category">
        <SingleSelectDropdown
          label="Category"
          labelClassName="sr-only"
          value={value.category || ""}
          onChange={(v) => handleFieldChange("category", v)}
          options={categoryOpts}
          searchable
          searchPlaceholder="Search category"
          listScroll="scroll"
        />
      </FilterField>

      {!hideValidTillYears ? (
        <FilterField label="Valid Till Years">
          <SingleSelectDropdown
            label="Valid Till Years"
            labelClassName="sr-only"
            value={value.validTillYears || ""}
            onChange={(v) => handleFieldChange("validTillYears", v)}
            options={validTillOpts}
            searchable
            searchPlaceholder="Search years..."
            listScroll="scroll"
          />
        </FilterField>
      ) : null}

      <FilterField label={fromDateLabel}>
        <DatePickerField
          label={fromDateLabel}
          labelClassName="sr-only"
          value={value.fromDate}
          onChange={(v) => handleFieldChange("fromDate", v)}
        />
      </FilterField>

      <FilterField label={toDateLabel}>
        <DatePickerField
          label={toDateLabel}
          labelClassName="sr-only"
          value={value.toDate}
          onChange={(v) => handleFieldChange("toDate", v)}
        />
      </FilterField>

      <FilterField label="State">
        <SingleSelectDropdown
          label="State"
          labelClassName="sr-only"
          value={value.state || ""}
          onChange={(v) => handleFieldChange("state", v)}
          options={stateOpts}
          searchable
          searchPlaceholder="Search state..."
          listScroll="short"
        />
      </FilterField>

      {!hideCity ? (
        <FilterField label="City">
          <input
            type="text"
            placeholder="City"
            value={value.city}
            onChange={(e) => handleFieldChange("city", e.target.value)}
            className={inputSelectClass}
          />
        </FilterField>
      ) : null}

      <FilterField label={companyNameLabel}>
        <SingleSelectDropdown
          label={companyNameLabel}
          labelClassName="sr-only"
          value={value.companyName || ""}
          onChange={(v) => handleFieldChange("companyName", v)}
          options={companyOpts}
          searchable
          searchPlaceholder="Search company..."
          listScroll="scroll"
        />
      </FilterField>
    </FilterGrid>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {showButton ? (
          <AdminFilterShell
            showButton
            open={open}
            onOpenChange={setOpen}
            isActive={open || filled}
            title={title}
            onApply={() => {}}
          />
        ) : null}
        {extraButtons}
        {children}
      </div>

      {showPanel ? (
        <AdminFilterShell
          showButton={false}
          open={open}
          onOpenChange={setOpen}
          isActive={open || filled}
          title={title}
          description={description}
          onClear={handleReset}
          onApply={handleApply}
          applyLabel="Search"
        >
          {filterFields}
        </AdminFilterShell>
      ) : null}
    </div>
  );
}

export { EMPTY_FILTERS as EMPTY_CERTIFIED_PRODUCTS_FILTERS };
