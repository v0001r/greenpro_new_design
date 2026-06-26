"use client";

import * as React from "react";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  MultiSelectFilter,
  type MultiSelectFilterOption,
} from "@/components/ui/filters/MultiSelectFilter";
import type { PaymentHistoryFilterStatus } from "@/lib/paymentApi";
import { isPaymentHistoryFilterStatus } from "@/lib/paymentApi";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";

export type PaymentHistoryFilters = {
  /** Admin: filter by vendor Mongo id — omit when empty */
  manufacturerId: string;
  /** registration | certification | renew — empty = all types */
  paymentType: "" | "registration" | "certification" | "renew";
  status: PaymentHistoryFilterStatus[];
};

export const EMPTY_PAYMENT_HISTORY_FILTERS: PaymentHistoryFilters = {
  manufacturerId: "",
  paymentType: "",
  status: [],
};

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  return [];
}

function normalizeFilters(value: Partial<PaymentHistoryFilters> | undefined): PaymentHistoryFilters {
  const pt = String(value?.paymentType ?? "").trim();
  const paymentType =
    pt === "registration" || pt === "certification" || pt === "renew"
      ? pt
      : "";
  return {
    manufacturerId: typeof value?.manufacturerId === "string" ? value.manufacturerId : "",
    paymentType,
    status: toStringArray(value?.status).filter(isPaymentHistoryFilterStatus),
  };
}

type Props = {
  appliedFilters: PaymentHistoryFilters;
  onApply: (next: PaymentHistoryFilters) => void;
  onReset: () => void;
  vendorOptions: MultiSelectFilterOption[];
  statusOptions: MultiSelectFilterOption[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  /** Align just the filters button inside its container */
  buttonAlign?: "start" | "end";
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function PaymentHistoryFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  vendorOptions,
  statusOptions,
  title = "Filter payments",
  description = "Narrow by vendor, payment type, or status.",
  open: openProp,
  onOpenChange,
  showButton = true,
  activeFilterCount = 0,
}: Props) {
  const [openInternal, setOpenInternal] = React.useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled ? onOpenChange! : setOpenInternal;

  const [draft, setDraft] = React.useState<PaymentHistoryFilters>(
    normalizeFilters(appliedFilters)
  );

  React.useEffect(() => {
    if (open) setDraft(normalizeFilters(appliedFilters));
  }, [open, appliedFilters]);

  const isAnyFilterActive = Boolean(
    appliedFilters.manufacturerId.trim() ||
      appliedFilters.paymentType ||
      appliedFilters.status.length > 0
  );

  const handleFieldChange = <K extends keyof PaymentHistoryFilters>(
    field: K,
    value: PaymentHistoryFilters[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setDraft(EMPTY_PAYMENT_HISTORY_FILTERS);
    onReset();
    setOpen(false);
  };

  const handleApply = async () => {
    onApply(normalizeFilters(draft));
    setOpen(false);
  };

  const vendorOpts = React.useMemo(
    () => [{ value: "", label: "All vendors" }, ...vendorOptions],
    [vendorOptions]
  );

  const filterFields = (
    <FilterGrid>
      <FilterField label="Vendor">
        <SingleSelectDropdown
          label="Vendor"
          labelClassName="sr-only"
          value={draft.manufacturerId}
          onChange={(manufacturerId) => handleFieldChange("manufacturerId", manufacturerId)}
          options={vendorOpts}
          searchable
          searchPlaceholder="Search vendor..."
        />
      </FilterField>

      <FilterField label="Payment Type">
        <SingleSelectDropdown
          label="Payment type"
          labelClassName="sr-only"
          value={draft.paymentType}
          onChange={(paymentType) =>
            handleFieldChange(
              "paymentType",
              paymentType as PaymentHistoryFilters["paymentType"]
            )
          }
          options={[
            { value: "", label: "All types" },
            { value: "registration", label: "Registration" },
            { value: "certification", label: "Certification" },
            { value: "renew", label: "Renewal" },
          ]}
        />
      </FilterField>

      <FilterField label="Status">
        <MultiSelectFilter
          className="w-full"
          label="Status"
          placeholder="Select status"
          values={draft.status}
          onChange={(values) =>
            handleFieldChange("status", values as PaymentHistoryFilters["status"])
          }
          options={statusOptions}
          showSelectAll
          searchable
          searchPlaceholder="Search status..."
          minWidthClassName="min-w-0"
          dropdownWidthClassName="w-full min-w-[220px]"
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
          activeFilterCount={activeFilterCount}
          isActive={activeFilterCount > 0 || isAnyFilterActive}
          title={title}
          onApply={() => {}}
        />
      ) : null}
      <AdminFilterShell
        showButton={false}
        open={open}
        onOpenChange={setOpen}
        activeFilterCount={activeFilterCount}
        isActive={activeFilterCount > 0 || isAnyFilterActive}
        title={title}
        description={description}
        onClear={handleReset}
        onApply={() => void handleApply()}
      >
        {filterFields}
      </AdminFilterShell>
    </>
  );
}
