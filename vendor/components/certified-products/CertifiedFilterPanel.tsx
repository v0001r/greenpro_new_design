'use client';

import { useEffect, useState } from 'react';
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
} from '@/components/ds/filter-panel';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export type CertifiedDraftFilters = {
  dateFrom: string;
  dateTo: string;
};

type Props = {
  open: boolean;
  applied: CertifiedDraftFilters;
  onClose: () => void;
  onApply: (filters: CertifiedDraftFilters) => void;
  onClear: () => void;
};

export default function CertifiedFilterPanel({
  open,
  applied,
  onClose,
  onApply,
  onClear,
}: Props) {
  const [draft, setDraft] = useState<CertifiedDraftFilters>(applied);

  useEffect(() => {
    if (open) setDraft(applied);
  }, [open, applied]);

  return (
    <EmbeddedFilterPanel
      open={open}
      title="Filter certified products"
      description="Narrow by URN certification status or created date range."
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
      <FilterGrid className="sm:grid-cols-2 lg:grid-cols-2">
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
