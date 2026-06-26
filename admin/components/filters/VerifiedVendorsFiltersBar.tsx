"use client";

import { useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";

export type VerifiedVendorsFilters = {
  registrationDate: string;
  status: "" | "active" | "inactive";
  company: string;
};

const EMPTY_FILTERS: VerifiedVendorsFilters = {
  registrationDate: "",
  status: "",
  company: "",
};

type Option = { value: string; label: string };

type Props = {
  value: VerifiedVendorsFilters;
  onChange: (next: VerifiedVendorsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  companyOptions: Option[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
};

export default function VerifiedVendorsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  companyOptions,
  title = "Filter verified vendors",
  description = "Narrow by registration date, status, or company.",
  open: openProp,
  onOpenChange,
  showButton = true,
}: Props) {
  const [openInternal, setOpenInternal] = useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) =>
        onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const handleFieldChange = (field: keyof VerifiedVendorsFilters, v: string) => {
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

  const companyOpts = [{ value: "", label: "All" }, ...companyOptions];
  const statusOpts: Option[] = [
    { value: "", label: "All" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  const isActive = Boolean(value.registrationDate || value.status || value.company);

  const filterFields = (
    <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3">
      <FilterField label="Registered Date">
        <input
          type="date"
          value={value.registrationDate}
          onChange={(e) => handleFieldChange("registrationDate", e.target.value)}
          className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition-colors focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
        />
      </FilterField>

      <FilterField label="Status">
        <SingleSelectDropdown
          label="Status"
          labelClassName="sr-only"
          value={value.status || ""}
          onChange={(v) => handleFieldChange("status", v)}
          options={statusOpts}
          searchable={false}
          listScroll="short"
        />
      </FilterField>

      <FilterField label="Company Name">
        <SingleSelectDropdown
          label="Company Name"
          labelClassName="sr-only"
          value={value.company || ""}
          onChange={(v) => handleFieldChange("company", v)}
          options={companyOpts}
          searchable
          searchPlaceholder="Search company..."
          listScroll="short"
        />
      </FilterField>
    </FilterGrid>
  );

  return (
    <>
      {showButton ? (
        <AdminFilterShell
          showButton
          open={open}
          onOpenChange={setOpen}
          isActive={isActive || open}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      <AdminFilterShell
        showButton={false}
        open={open}
        onOpenChange={setOpen}
        isActive={isActive || open}
        title={title}
        description={description}
        onClear={handleReset}
        onApply={handleApply}
        applyLabel="Search"
      >
        {filterFields}
      </AdminFilterShell>
    </>
  );
}

export { EMPTY_FILTERS as EMPTY_VERIFIED_VENDORS_FILTERS };
