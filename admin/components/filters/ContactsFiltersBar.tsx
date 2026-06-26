"use client";

import { useMemo, useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";

export type ContactsFilters = {
  hasMessage: "" | "yes" | "no";
  fromDate: string; // yyyy-mm-dd
  toDate: string; // yyyy-mm-dd
  sort:
    | "newest"
    | "oldest"
    | "name_asc"
    | "name_desc"
    | "email_asc"
    | "email_desc"
    | "phone_asc"
    | "phone_desc";
};

const EMPTY_FILTERS: ContactsFilters = {
  hasMessage: "",
  fromDate: "",
  toDate: "",
  sort: "newest",
};

type Option = { value: string; label: string };

type Props = {
  value: ContactsFilters;
  onChange: (next: ContactsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  title?: string;
  description?: string;
  /** Controlled open state */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** When false, only renders the bar (no trigger button) */
  showButton?: boolean;
  /** When false, only renders the trigger button (no panel) */
  showPanel?: boolean;
};

export function ContactsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  title = "Filter contacts",
  description = "Narrow by message, date range, or sort order.",
  open: openProp,
  onOpenChange,
  showButton = true,
  showPanel = true,
}: Props) {
  const [openInternal, setOpenInternal] = useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) =>
        onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const hasMessageOptions: Option[] = useMemo(
    () => [
      { value: "", label: "All" },
      { value: "yes", label: "Has message" },
      { value: "no", label: "Empty message" },
    ],
    []
  );

  const sortOptions: Option[] = useMemo(
    () => [
      { value: "newest", label: "Newest first" },
      { value: "oldest", label: "Oldest first" },
      { value: "name_asc", label: "Name A–Z" },
      { value: "name_desc", label: "Name Z–A" },
      { value: "email_asc", label: "Email A–Z" },
      { value: "email_desc", label: "Email Z–A" },
      { value: "phone_asc", label: "Phone A–Z" },
      { value: "phone_desc", label: "Phone Z–A" },
    ],
    []
  );

  const handleFieldChange = (field: keyof ContactsFilters, v: string) => {
    onChange({ ...value, [field]: v } as ContactsFilters);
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

  const isFilled =
    value.hasMessage !== "" ||
    value.fromDate !== "" ||
    value.toDate !== "" ||
    value.sort !== "newest";

  const filterFields = (
    <FilterGrid>
      <FilterField label="Has Message">
        <SingleSelectDropdown
          className="w-full min-w-0"
          label="Has Message"
          labelClassName="sr-only"
          value={value.hasMessage}
          onChange={(v) => handleFieldChange("hasMessage", v)}
          options={hasMessageOptions}
          searchable={false}
          listScroll="short"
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

      <FilterField label="Sort">
        <SingleSelectDropdown
          className="w-full min-w-0"
          label="Sort"
          labelClassName="sr-only"
          value={value.sort}
          onChange={(v) => handleFieldChange("sort", v)}
          options={sortOptions}
          searchable={false}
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
          isActive={open || isFilled}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      {showPanel ? (
        <AdminFilterShell
          showButton={false}
          open={open}
          onOpenChange={setOpen}
          isActive={open || isFilled}
          title={title}
          description={description}
          onClear={handleReset}
          onApply={handleApply}
        >
          {filterFields}
        </AdminFilterShell>
      ) : null}
    </>
  );
}

export { EMPTY_FILTERS as EMPTY_CONTACTS_FILTERS };
