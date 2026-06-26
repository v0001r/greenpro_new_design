"use client";

import * as React from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  SingleSelectDropdown,
  type SingleSelectOption,
} from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";
import type { PaymentHistoryFilterStatus } from "@/lib/paymentApi";
import { isPaymentHistoryFilterStatus } from "@/lib/paymentApi";

export type PaymentHistoryFilters = {
  vendor: string;
  forType: "" | "certification" | "registration";
  mode: string;
  status: "" | PaymentHistoryFilterStatus;
  createdOn: string; // YYYY-MM-DD
};

export const EMPTY_PAYMENT_HISTORY_FILTERS: PaymentHistoryFilters = {
  vendor: "",
  forType: "",
  mode: "",
  status: "",
  createdOn: "",
};

type Props = {
  value: PaymentHistoryFilters;
  onSearch: (next: PaymentHistoryFilters) => void;
  onReset: () => void;
  vendorOptions: SingleSelectOption[];
  paymentForOptions?: SingleSelectOption[];
  paymentModeOptions: SingleSelectOption[];
  statusOptions: SingleSelectOption[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  showPanel?: boolean;
};

export default function PaymentHistoryFiltersBarInline({
  value,
  onSearch,
  onReset,
  vendorOptions,
  paymentForOptions,
  paymentModeOptions,
  statusOptions,
  title = "Filter payments",
  description = "Narrow by vendor, payment type, mode, status, or date.",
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

  const [draft, setDraft] = React.useState<PaymentHistoryFilters>(value);

  React.useEffect(() => {
    if (!open) return;
    setDraft(value);
  }, [open, value]);

  const isAnyFilterActive = Boolean(
    value.vendor || value.forType || value.mode || value.status || value.createdOn
  );

  const vendorOpts = React.useMemo(
    () => [{ value: "", label: "All" }, ...vendorOptions],
    [vendorOptions]
  );

  const paymentForOpts: SingleSelectOption[] =
    paymentForOptions ??
    ([
      { value: "", label: "All" },
      { value: "certification", label: "Certification" },
      { value: "registration", label: "Registration" },
    ] as SingleSelectOption[]);

  const modeOpts = React.useMemo(
    () => [{ value: "", label: "All" }, ...paymentModeOptions],
    [paymentModeOptions]
  );

  const handleFieldChange = <K extends keyof PaymentHistoryFilters>(
    field: K,
    nextValue: PaymentHistoryFilters[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: nextValue }));
  };

  const handleApply = () => {
    onSearch(draft);
    setOpen(false);
  };

  const handleReset = () => {
    setDraft(EMPTY_PAYMENT_HISTORY_FILTERS);
    onReset();
    setOpen(false);
  };

  const filterFields = (
    <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3">
      <FilterField label="Vendors">
        <SingleSelectDropdown
          label="Vendors"
          labelClassName="sr-only"
          value={draft.vendor || ""}
          onChange={(v) => handleFieldChange("vendor", v)}
          options={vendorOpts}
          searchable
          searchPlaceholder="Search vendors..."
          listScroll="short"
        />
      </FilterField>

      <FilterField label="Payment For">
        <SingleSelectDropdown
          label="Payment for"
          labelClassName="sr-only"
          value={draft.forType || ""}
          onChange={(v) =>
            handleFieldChange(
              "forType",
              v as PaymentHistoryFilters["forType"]
            )
          }
          options={paymentForOpts}
          searchable={false}
          listScroll="short"
        />
      </FilterField>

      <FilterField label="Payment Mode">
        <SingleSelectDropdown
          label="Payment mode"
          labelClassName="sr-only"
          value={draft.mode || ""}
          onChange={(v) => handleFieldChange("mode", v)}
          options={modeOpts}
          searchable
          searchPlaceholder="Search modes..."
          listScroll="short"
        />
      </FilterField>

      <FilterField label="Status">
        <SingleSelectDropdown
          label="Status"
          labelClassName="sr-only"
          value={draft.status || ""}
          onChange={(v) =>
            handleFieldChange(
              "status",
              v && isPaymentHistoryFilterStatus(v)
                ? v
                : ("" as PaymentHistoryFilters["status"])
            )
          }
          options={statusOptions}
          searchable={false}
          listScroll="short"
        />
      </FilterField>

      <FilterField label="Created On">
        <DatePickerField
          label="Created on"
          labelClassName="sr-only"
          value={draft.createdOn || ""}
          onChange={(v) => handleFieldChange("createdOn", v)}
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
          isActive={open || isAnyFilterActive}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      {showPanel ? (
        <AdminFilterShell
          showButton={false}
          open={open}
          onOpenChange={setOpen}
          isActive={open || isAnyFilterActive}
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
