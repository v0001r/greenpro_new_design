'use client';

import { useEffect, useState } from 'react';
import MultiSelectDropdown from '@/components/ui/MultiSelectDropdown';
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
} from '@/components/ds/filter-panel';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export type RenewDraftFilters = {
  category: string[];
  dateFrom: string;
  dateTo: string;
};

type Props = {
  open: boolean;
  categoryOptions: string[];
  applied: RenewDraftFilters;
  onClose: () => void;
  onApply: (filters: RenewDraftFilters) => void;
  onClear: () => void;
};

export default function RenewFilterPanel({
  open,
  categoryOptions,
  applied,
  onClose,
  onApply,
  onClear,
}: Props) {
  const [draft, setDraft] = useState<RenewDraftFilters>(applied);

  useEffect(() => {
    if (open) setDraft(applied);
  }, [open, applied]);

  return (
    <EmbeddedFilterPanel
      open={open}
      title="Filter renewal products"
      description="Narrow by category or certification date range."
      onClear={() => {
        onClear();
        onClose();
      }}
      onCancel={onClose}
      onApply={() => {
        onApply(draft);
        onClose();
      }}
    >
      <FilterGrid>
        <FilterField label="Category">
          <MultiSelectDropdown
            placeholder="Select categories"
            searchPlaceholder="Search category"
            options={categoryOptions.map((c) => ({ value: c, label: c }))}
            value={draft.category}
            onChange={(next) => setDraft((prev) => ({ ...prev, category: next }))}
          />
        </FilterField>

        <FilterField label="Created from" hint="Format: DD-MM-YYYY (e.g. 12-06-2026)">
          <input
            type="date"
            value={draft.dateFrom}
            onChange={(e) => setDraft((prev) => ({ ...prev, dateFrom: e.target.value }))}
            className={cn(motion.input, 'w-full')}
            aria-label="Created from"
          />
        </FilterField>

        <FilterField label="Created to" hint="Format: DD-MM-YYYY (e.g. 30-06-2026)">
          <input
            type="date"
            value={draft.dateTo}
            onChange={(e) => setDraft((prev) => ({ ...prev, dateTo: e.target.value }))}
            className={cn(motion.input, 'w-full')}
            aria-label="Created to"
          />
        </FilterField>
      </FilterGrid>
    </EmbeddedFilterPanel>
  );
}
