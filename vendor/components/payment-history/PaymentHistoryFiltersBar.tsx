'use client';

import * as React from 'react';
import { FiltersPopover } from '@/components/ui/filters/FiltersPopover';
import { adminApplyButtonClassName, adminResetButtonClassName } from '@/lib/filterButtonStyles';
import {
  MultiSelectFilter,
  type MultiSelectFilterOption,
} from '@/components/ui/filters/MultiSelectFilter';
import { SingleSelectDropdown } from '@/components/ui/filters/SingleSelectDropdown';
import {
  isPaymentHistoryFilterStatus,
  type PaymentHistoryFilterStatus,
} from '@/lib/paymentsList';

export type PaymentHistoryFilters = {
  /** registration | certification | renew — empty = all types */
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
  appliedFilters: PaymentHistoryFilters;
  onApply: (next: PaymentHistoryFilters) => void;
  onReset: () => void;
  statusOptions: MultiSelectFilterOption[];
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showButton?: boolean;
  buttonAlign?: 'start' | 'end';
  activeFilterCount?: number;
  variant?: 'default' | 'portal';
};

export default function PaymentHistoryFiltersBar({
  appliedFilters,
  onApply,
  onReset,
  statusOptions,
  title = 'Filters',
  open: openProp,
  onOpenChange,
  showButton = true,
  buttonAlign = 'end',
  activeFilterCount = 0,
  variant = 'portal',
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

  const isAnyFilterActive = Boolean(appliedFilters.paymentType || appliedFilters.status.length > 0);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply(normalizeFilters(draft));
    setOpen(false);
  };

  if (!showButton) return null;

  return (
    <FiltersPopover
      title={title}
      buttonLabel="Filters"
      variant={variant}
      activeFilterCount={activeFilterCount}
      isActive={activeFilterCount > 0 || isAnyFilterActive}
      open={open}
      onOpenChange={setOpen}
      align={buttonAlign}
      buttonAlign={buttonAlign}
      panelClassName="text-[13px] font-normal [&_*]:font-normal"
      titleClassName="text-sm font-medium normal-case tracking-wide"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-3">
          <div className="min-w-0 space-y-1">
            <SingleSelectDropdown
              label="Payment type"
              value={draft.paymentType}
              onChange={(paymentType) =>
                handleFieldChange('paymentType', paymentType as PaymentHistoryFilters['paymentType'])
              }
              options={[
                { value: '', label: 'All types' },
                { value: 'registration', label: 'Registration' },
                { value: 'certification', label: 'Certification' },
                { value: 'renew', label: 'Renewal' },
              ]}
            />
          </div>

          <div className="min-w-0 space-y-1">
            <MultiSelectFilter
              className="w-full"
              label="Status"
              placeholder="Select status"
              values={draft.status}
              onChange={(values) =>
                handleFieldChange('status', values as PaymentHistoryFilters['status'])
              }
              options={statusOptions}
              showSelectAll
              searchable
              searchPlaceholder="Search status..."
              minWidthClassName="min-w-0"
              dropdownWidthClassName="w-full min-w-[220px]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={handleReset} className={adminResetButtonClassName}>
            Clear
          </button>
          <button type="submit" className={adminApplyButtonClassName}>
            Apply
          </button>
        </div>
      </form>
    </FiltersPopover>
  );
}
