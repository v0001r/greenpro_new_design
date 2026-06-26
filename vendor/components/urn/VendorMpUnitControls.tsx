'use client';

import { Cloud } from 'lucide-react';
import type { ReactNode } from 'react';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import { cn } from '@/lib/cn';

/** Manufacturing Process tab — add-unit list shell (vendor). */
export function VendorMpAddUnitList({
  label = 'Add Manufacturing Unit',
  onAdd,
  disabled = false,
  children,
}: {
  label?: string;
  onAdd: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn(urnDetailsTheme.processSectionCard, 'mb-6')}>
      <div className="flex w-full items-center justify-between border-b border-border-subtle px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <button
          type="button"
          disabled={disabled}
          onClick={onAdd}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Add
        </button>
      </div>
      <div className="space-y-6 p-4">{children}</div>
    </div>
  );
}

/** Collapsible unit row header — active sidebar color + optional Delete. */
export function VendorMpUnitRowHeader({
  title = 'Manufacturing Unit',
  isOpen,
  onToggle,
  showDelete,
  onDelete,
  disabled = false,
}: {
  title?: string;
  isOpen: boolean;
  onToggle: () => void;
  showDelete: boolean;
  onDelete?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-stretch overflow-hidden border-b border-border-subtle bg-surface">
      <button
        type="button"
        disabled={disabled}
        onClick={onToggle}
        aria-expanded={isOpen}
        className={cn(urnDetailsTheme.unitAccordionHeader, 'rounded-none')}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Cloud size={16} className="shrink-0" aria-hidden />
          <span className="truncate">{title}</span>
        </span>
        <span className="shrink-0 text-xs" aria-hidden>
          {isOpen ? '▾' : '▸'}
        </span>
      </button>
      {showDelete && onDelete ? (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete();
          }}
          className="shrink-0 self-stretch rounded-none bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground transition-colors hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Delete
        </button>
      ) : null}
    </div>
  );
}

export const vendorMpProductRowDeleteClass =
  'rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60';

export const vendorMpProductRowAddClass =
  'rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60';

/** Raw Materials document tables — red trash icon (vendor). */
export { vendorDocumentDeleteButtonClass as vendorRawMaterialsDocumentDeleteClass } from '@/components/urn/DocumentDeleteIconButton';
