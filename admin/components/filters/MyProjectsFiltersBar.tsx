"use client";

import { useState } from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";

export type MyProjectsFilters = {
  projectCode: string;
  phoneNumber: string;
  state: string;
  entityType: string;
  turnoverRange: string;
  name: string;
  email: string;
};

const STATES = ["All", "Andhra Pradesh", "Delhi", "Karnataka", "Maharashtra"];
const ENTITY_TYPES = ["All", "Company", "Individual", "Trust / Society"];
const TURNOVER_RANGES = ["All", "< 5 Cr", "5–25 Cr", "25–100 Cr", "> 100 Cr"];

const EMPTY_FILTERS: MyProjectsFilters = {
  projectCode: "",
  phoneNumber: "",
  state: "",
  entityType: "",
  turnoverRange: "",
  name: "",
  email: "",
};

type Props = {
  value: MyProjectsFilters;
  onChange: (next: MyProjectsFilters) => void;
  onSearch: () => void;
  onReset: () => void;
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  /** Place the Filters button in a toolbar - pass children (e.g. Search, Bulk Actions) to render alongside */
  children?: React.ReactNode;
};

const inputClassName =
  "w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

const selectClassName =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-800 outline-none transition-colors focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

export default function MyProjectsFiltersBar({
  value,
  onChange,
  onSearch,
  onReset,
  title = "My Projects",
  description = "Narrow by project code, contact details, state, or entity type.",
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

  const handleFieldChange = (field: keyof MyProjectsFilters, v: string) => {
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

  const isActive = Boolean(
    value.projectCode ||
      value.phoneNumber ||
      value.state ||
      value.entityType ||
      value.turnoverRange ||
      value.name ||
      value.email
  );

  const filterFields = (
    <FilterGrid className="md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <FilterField label="Project Code">
        <input
          type="text"
          placeholder="Project Code"
          value={value.projectCode}
          onChange={(e) => handleFieldChange("projectCode", e.target.value)}
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="Phone Number">
        <input
          type="text"
          placeholder="Phone Number"
          value={value.phoneNumber}
          onChange={(e) => handleFieldChange("phoneNumber", e.target.value)}
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="State">
        <select
          value={value.state || ""}
          onChange={(e) => handleFieldChange("state", e.target.value)}
          className={selectClassName}
        >
          {STATES.map((s) => (
            <option key={s} value={s === "All" ? "" : s}>
              {s}
            </option>
          ))}
        </select>
      </FilterField>

      <FilterField label="Type of the Entity">
        <select
          value={value.entityType || ""}
          onChange={(e) => handleFieldChange("entityType", e.target.value)}
          className={selectClassName}
        >
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t === "All" ? "" : t}>
              {t}
            </option>
          ))}
        </select>
      </FilterField>

      <FilterField label="Turnover Range (Cr)">
        <select
          value={value.turnoverRange || ""}
          onChange={(e) => handleFieldChange("turnoverRange", e.target.value)}
          className={selectClassName}
        >
          {TURNOVER_RANGES.map((r) => (
            <option key={r} value={r === "All" ? "" : r}>
              {r}
            </option>
          ))}
        </select>
      </FilterField>

      <FilterField label="Name">
        <input
          type="text"
          placeholder="Name"
          value={value.name}
          onChange={(e) => handleFieldChange("name", e.target.value)}
          className={inputClassName}
        />
      </FilterField>

      <FilterField label="Email Address" className="md:col-span-2">
        <input
          type="email"
          placeholder="Email Address"
          value={value.email}
          onChange={(e) => handleFieldChange("email", e.target.value)}
          className={inputClassName}
        />
      </FilterField>
    </FilterGrid>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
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

export { EMPTY_FILTERS };
