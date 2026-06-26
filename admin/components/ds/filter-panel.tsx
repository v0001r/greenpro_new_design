import { SlidersHorizontal, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ds/button';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export type FilterChip = {
  id: string;
  label: string;
  onRemove: () => void;
};

export function FilterToggleButton({
  active,
  count,
  onClick,
  className,
}: {
  active?: boolean;
  count?: number;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-filters-anchor="true"
      className={cn(
        motion.btnOutline,
        'relative inline-flex h-9 items-center gap-2 px-3 text-sm',
        active && 'border-primary/30 bg-primary text-primary-foreground shadow-sm',
        className
      )}
    >
      <SlidersHorizontal className="h-4 w-4" />
      Filter
      {count && count > 0 ? (
        <span className={cn(ds.filterBadge, 'absolute -right-1.5 -top-1.5')}>{count}</span>
      ) : null}
    </button>
  );
}

export function EmbeddedFilterPanel({
  open,
  title,
  description,
  onClear,
  onApply,
  onCancel,
  applyLabel = 'Apply filters',
  children,
}: {
  open: boolean;
  title?: string;
  description?: string;
  onClear?: () => void;
  onApply: () => void;
  onCancel: () => void;
  applyLabel?: string;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="animate-in fade-in slide-in-from-top-1 border-b border-border-subtle bg-surface duration-150">
      {title || description ? (
        <div className="border-b border-border-subtle/60 px-4 py-3">
          {title ? <h3 className="text-sm font-semibold text-foreground">{title}</h3> : null}
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className="px-4 py-4">{children}</div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle/60 px-4 py-3">
        {onClear ? (
          <Button variant="ghost" size="sm" onClick={onClear} className="mr-auto">
            Clear all
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" onClick={onApply}>
          {applyLabel}
        </Button>
      </div>
    </div>
  );
}

export function FilterField({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function FilterGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-3', className)}>{children}</div>
  );
}

export function FilterChips({
  chips,
  onClearAll,
  className,
}: {
  chips: FilterChip[];
  onClearAll?: () => void;
  className?: string;
}) {
  if (chips.length === 0) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1.5 border-b border-border-subtle bg-surface px-3 py-2',
        className
      )}
    >
      {chips.map((chip) => (
        <span
          key={chip.id}
          className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[11px] text-foreground shadow-[var(--shadow-ds-xs)]"
        >
          {chip.label}
          <button
            type="button"
            onClick={chip.onRemove}
            className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
            aria-label={`Remove ${chip.label}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {onClearAll && chips.length > 1 ? (
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-primary hover:underline"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}
