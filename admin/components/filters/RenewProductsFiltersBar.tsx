"use client";

import * as React from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown, type SingleSelectOption } from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";

export type RenewProductsFilters = {
  category: string;
  state: string;
  addedOn: string; // YYYY-MM-DD
};

const EMPTY_FILTERS: RenewProductsFilters = {
  category: "",
  state: "",
  addedOn: "",
};

type Props = {
  value: RenewProductsFilters;
  onChange: (next: RenewProductsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  categoryOptions: SingleSelectOption[];
  stateOptions: SingleSelectOption[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  showPanel?: boolean;
};

export default function RenewProductsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  categoryOptions,
  stateOptions,
  title = "Filter renew products",
  description = "Narrow by category, state, or added date.",
  open: openProp,
  onOpenChange,
  showButton = true,
  showPanel = true,
}: Props) {
  const [openInternal, setOpenInternal] = React.useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) =>
        onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const handleFieldChange = (field: keyof RenewProductsFilters, v: string) => {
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

  const categoryOpts = React.useMemo(
    () => [{ value: "", label: "All" }, ...categoryOptions],
    [categoryOptions]
  );
  const stateOpts = React.useMemo(
    () => [{ value: "", label: "All" }, ...stateOptions],
    [stateOptions]
  );

  const isActive = Boolean(value.category || value.state || value.addedOn);

  const filterFields = (
    <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3">
      <FilterField label="Category">
        <SingleSelectDropdown
          label="Category"
          labelClassName="sr-only"
          value={value.category || ""}
          onChange={(v) => handleFieldChange("category", v)}
          options={categoryOpts}
          searchable
          searchPlaceholder="Search category"
          listScroll="short"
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

      <FilterField label="Added On">
        <DatePickerField
          label="Added on"
          labelClassName="sr-only"
          value={value.addedOn || ""}
          onChange={(v) => handleFieldChange("addedOn", v)}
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
          isActive={open || isActive}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      {showPanel ? (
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
      ) : null}
    </>
  );
}

export { EMPTY_FILTERS as EMPTY_RENEW_PRODUCTS_FILTERS };
