'use client';

import { useEffect, useState } from 'react';
import MultiSelectDropdown from '@/components/ui/MultiSelectDropdown';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
} from '@/components/ds/filter-panel';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export type EOIListDraftFilters = {
  status: number[];
  category: string[];
  dateFrom: string;
  dateTo: string;
  countryId: string;
  state: string;
  city: string;
};

type CountryOption = {
  id: string;
  name: string;
};

type Props = {
  open: boolean;
  categoryOptions: string[];
  countryOptions: CountryOption[];
  countriesLoading?: boolean;
  applied: EOIListDraftFilters;
  onClose: () => void;
  onApply: (filters: EOIListDraftFilters) => void;
  onClear: () => void;
};

export default function FilterPanel({
  open,
  categoryOptions,
  countryOptions,
  countriesLoading = false,
  applied,
  onClose,
  onApply,
  onClear,
}: Props) {
  const [draft, setDraft] = useState<EOIListDraftFilters>(applied);

  useEffect(() => {
    if (open) setDraft(applied);
  }, [open, applied]);

  return (
    <EmbeddedFilterPanel
      open={open}
      title="Filter URN batches"
      description="Narrow by status, category, location, or created date range."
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
      <FilterGrid className="lg:grid-cols-3">
        <FilterField label="Country">
          <SingleSelectDropdown
            className="w-full min-w-0 [&>button]:h-9 [&>button]:rounded-md [&>button]:border-border [&>button]:bg-surface"
            dropdownMinWidth="min-w-0"
            size="sm"
            value={draft.countryId}
            onChange={(countryId) => {
              setDraft((prev) => ({ ...prev, countryId }));
            }}
            options={[
              { value: '', label: 'All countries' },
              ...countryOptions.map((c) => ({ value: c.id, label: c.name })),
            ]}
            searchable
            searchPlaceholder="Search country..."
            placeholder="All countries"
            listScroll="short"
            disabled={countriesLoading}
          />
        </FilterField>

        <FilterField label="State">
          <input
            type="text"
            value={draft.state}
            onChange={(e) => setDraft((prev) => ({ ...prev, state: e.target.value }))}
            placeholder="e.g. Telangana"
            className={cn(motion.input, 'w-full')}
          />
        </FilterField>

        <FilterField label="City">
          <input
            type="text"
            value={draft.city}
            onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
            placeholder="e.g. Hyderabad"
            className={cn(motion.input, 'w-full')}
          />
        </FilterField>

        <FilterField label="Status">
          <MultiSelectDropdown
            placeholder="Select status"
            searchPlaceholder="Search status"
            options={[
              { value: '0', label: 'Pending' },
              { value: '1', label: 'Submitted' },
              { value: '2', label: 'Certified' },
            ]}
            value={draft.status.map(String)}
            onChange={(next) =>
              setDraft((prev) => ({ ...prev, status: next.map(Number) }))
            }
          />
        </FilterField>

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
