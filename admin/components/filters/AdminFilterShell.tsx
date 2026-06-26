'use client';

import type { ReactNode } from 'react';
import {
  EmbeddedFilterPanel,
  FilterToggleButton,
} from '@/components/ds/filter-panel';

type AdminFilterShellProps = {
  showButton?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  activeFilterCount?: number;
  isActive?: boolean;
  title?: string;
  description?: string;
  onClear?: () => void;
  onApply: () => void;
  applyPending?: boolean;
  applyLabel?: string;
  children?: ReactNode;
};

export function AdminFilterShell({
  showButton = false,
  open = false,
  onOpenChange,
  activeFilterCount = 0,
  isActive = false,
  title,
  description,
  onClear,
  onApply,
  applyPending = false,
  applyLabel = 'Apply filters',
  children,
}: AdminFilterShellProps) {
  if (showButton) {
    return (
      <FilterToggleButton
        active={open || isActive || activeFilterCount > 0}
        count={activeFilterCount}
        onClick={() => onOpenChange?.(!open)}
      />
    );
  }

  return (
    <EmbeddedFilterPanel
      open={open}
      title={title}
      description={description}
      onClear={onClear}
      onCancel={() => onOpenChange?.(false)}
      onApply={onApply}
      applyLabel={applyPending ? 'Please wait…' : applyLabel}
    >
      {children}
    </EmbeddedFilterPanel>
  );
}
