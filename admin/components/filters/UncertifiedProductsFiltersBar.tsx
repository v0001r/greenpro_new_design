"use client";

import { useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";

export type UncertifiedProductsFilters = {
  category: string;
  validTillYears: string;
  fromDate: string;
  toDate: string;
  state: string;
  city: string;
  companyName: string;
};

const EMPTY_FILTERS: UncertifiedProductsFilters = {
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
  value: UncertifiedProductsFilters;
  onChange: (next: UncertifiedProductsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  categoryOptions: Option[];
  validTillYearsOptions: Option[];
  stateOptions: Option[];
  companyNameOptions: Option[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  children?: React.ReactNode;
};

export default function UncertifiedProductsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  categoryOptions,
  validTillYearsOptions,
  stateOptions,
  companyNameOptions,
  title = "Un-certified Products",
  description = "Narrow by category, validity, location, or company.",
  open: openProp,
  onOpenChange,
  showButton = true,
  children,
}: Props) {
  const [openInternal, setOpenInternal] = useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) =>
        onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const handleFieldChange = (field: keyof UncertifiedProductsFilters, v: string) => {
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

  const inputSelectClass =
    "w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

  const isActive = Boolean(
    value.category ||
      value.validTillYears ||
      value.fromDate ||
      value.toDate ||
      value.state ||
      value.city ||
      value.companyName
  );

  const filterFields = (
    <FilterGrid className="md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      <FilterField label="From Date">
        <DatePickerField
          label="From Date"
          labelClassName="sr-only"
          value={value.fromDate}
          onChange={(v) => handleFieldChange("fromDate", v)}
        />
      </FilterField>

      <FilterField label="To Date">
        <DatePickerField
          label="To Date"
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

      <FilterField label="City">
        <input
          type="text"
          placeholder="City"
          value={value.city}
          onChange={(e) => handleFieldChange("city", e.target.value)}
          className={inputSelectClass}
        />
      </FilterField>

      <FilterField label="Company Name">
        <SingleSelectDropdown
          label="Company Name"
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
            isActive={open || isActive}
            title={title}
            onApply={() => {}}
          />
        ) : null}
        {children}
      </div>

      <AdminFilterShell
        showButton={false}
        open={open}
        onOpenChange={setOpen}
        isActive={open || isActive}
        title={title}
        description={description}
        onClear={handleReset}
        onApply={handleApply}
        applyLabel="Search"
      >
        {filterFields}
      </AdminFilterShell>
    </div>
  );
}

export { EMPTY_FILTERS as EMPTY_UNCERTIFIED_PRODUCTS_FILTERS };
