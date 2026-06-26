"use client";

import { useEffect, useState } from "react";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  SingleSelectDropdown,
  type SingleSelectOption,
} from "@/components/ui/filters/SingleSelectDropdown";

export type SubscribersFilters = {
  createdOn: string;
  subscriberFor: string;
};

export const EMPTY_SUBSCRIBERS_FILTERS: SubscribersFilters = {
  createdOn: "",
  subscriberFor: "",
};

type Props = {
  appliedFilters: SubscribersFilters;
  onApply: (next: SubscribersFilters) => void;
  onReset: () => void;
  subscriberForOptions: SingleSelectOption[];
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  applyPending?: boolean;
  activeFilterCount?: number;
  variant?: "default" | "portal";
};

export default function SubscribersFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  subscriberForOptions,
  title = "Filter subscribers",
  description = "Narrow by created date or subscriber type.",
  open: openProp,
  onOpenChange,
  showButton = true,
  applyPending = false,
  activeFilterCount = 0,
}: Props) {
  const [draft, setDraft] = useState<SubscribersFilters>(appliedFilters);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (openProp) {
      setDraft(appliedFilters);
    }
  }, [openProp, appliedFilters]);

  const subscriberForOpts = [{ value: "", label: "All" }, ...subscriberForOptions];

  const handleReset = () => {
    setDraft(EMPTY_SUBSCRIBERS_FILTERS);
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
      <FilterField label="Created On">
        <DatePickerField
          label="Created on"
          labelClassName="sr-only"
          value={draft.createdOn}
          onChange={(v) => setDraft((prev) => ({ ...prev, createdOn: v }))}
        />
      </FilterField>

      <FilterField label="Subscriber For">
        <SingleSelectDropdown
          className="w-full min-w-0"
          label="Subscriber for"
          labelClassName="sr-only"
          value={draft.subscriberFor}
          onChange={(v) => setDraft((prev) => ({ ...prev, subscriberFor: v }))}
          options={subscriberForOpts}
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
