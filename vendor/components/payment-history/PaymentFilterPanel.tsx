'use client';

import { useEffect, useState } from 'react';
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
} from '@/components/ds/filter-panel';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import {
  MultiSelectFilter,
  type MultiSelectFilterOption,
} from '@/components/ui/filters/MultiSelectFilter';
import {
  isPaymentHistoryFilterStatus,
  type PaymentHistoryFilterStatus,
} from '@/lib/paymentsList';

export type PaymentHistoryFilters = {
  paymentType: '' | 'registration' | 'certification' | 'renew';
  status: PaymentHistoryFilterStatus[];
};

export const EMPTY_PAYMENT_HISTORY_FILTERS: PaymentHistoryFilters = {
  paymentType: '',
  status: [],
};

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  return [];
}

function normalizeFilters(value: Partial<PaymentHistoryFilters> | undefined): PaymentHistoryFilters {
  const pt = String(value?.paymentType ?? '').trim();
  const paymentType =
    pt === 'registration' || pt === 'certification' || pt === 'renew' ? pt : '';
  return {
    paymentType,
    status: toStringArray(value?.status).filter(isPaymentHistoryFilterStatus),
  };
}

type Props = {
  open: boolean;
  applied: PaymentHistoryFilters;
  statusOptions: MultiSelectFilterOption[];
  onClose: () => void;
  onApply: (filters: PaymentHistoryFilters) => void;
  onClear: () => void;
};

export default function PaymentFilterPanel({
  open,
  applied,
  statusOptions,
  onClose,
  onApply,
  onClear,
}: Props) {
  const [draft, setDraft] = useState<PaymentHistoryFilters>(normalizeFilters(applied));

  useEffect(() => {
    if (open) setDraft(normalizeFilters(applied));
  }, [open, applied]);

  return (
    <EmbeddedFilterPanel
      open={open}
      title="Filter payments"
      description="Narrow by payment type, verification status, or date range."
      onClear={() => {
        onClear();
        onClose();
      }}
      onCancel={onClose}
      onApply={() => {
        onApply(normalizeFilters(draft));
        onClose();
      }}
    >
      <FilterGrid>
        <FilterField label="Payment type">
          <SingleSelectDropdown
            className="w-full min-w-0 [&>button]:h-9 [&>button]:rounded-md [&>button]:border-border [&>button]:bg-surface"
            dropdownMinWidth="min-w-0"
            size="sm"
            value={draft.paymentType}
            onChange={(paymentType) =>
              setDraft((prev) => ({
                ...prev,
                paymentType: paymentType as PaymentHistoryFilters['paymentType'],
              }))
            }
            options={[
              { value: '', label: 'All types' },
              { value: 'registration', label: 'Registration' },
              { value: 'certification', label: 'Certification' },
              { value: 'renew', label: 'Renewal' },
            ]}
            placeholder="All types"
          />
        </FilterField>

        <FilterField label="Verification status">
          <MultiSelectFilter
            className="w-full"
            placeholder="Select status"
            values={draft.status}
            onChange={(values) =>
              setDraft((prev) => ({
                ...prev,
                status: values as PaymentHistoryFilters['status'],
              }))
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
    </EmbeddedFilterPanel>
  );
}
