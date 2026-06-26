'use client';

import { ChevronDown, FileQuestion } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { urnDetailsTheme } from '@/components/products/urn-details/urnDetailsTheme';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';

export function SectionIntro({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-primary/20 bg-primary-soft/20 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
      {children}
    </div>
  );
}

export function SectionAccordion({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 bg-primary-soft/30 px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-primary-soft/45"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>
      {open ? (
        <div className={cn('border-t border-border-subtle px-4 py-4', motion.expandPanel)}>{children}</div>
      ) : null}
    </div>
  );
}

export function SectionField({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      {children}
    </div>
  );
}

export function SectionPanel({
  title,
  children,
  tone = 'default',
}: {
  title: string;
  children: ReactNode;
  tone?: 'default' | 'green';
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle">
      <div
        className={cn(
          'border-b border-border-subtle px-4 py-2.5 text-sm font-semibold text-foreground',
          tone === 'green' && 'bg-primary-soft/40'
        )}
      >
        {title}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function DocumentTableEmpty({
  columns,
  emptyLabel = 'No file uploaded',
}: {
  columns: string[];
  emptyLabel?: string;
}) {
  return (
    <div className="w-full min-w-0 rounded-lg border border-border-subtle">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-surface-muted/40 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {columns.map((col) => (
              <th
                key={col}
                className={cn('px-4 py-2.5', col.toLowerCase() === 'actions' && 'text-right')}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={columns.length} className="px-4 py-10 text-center">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-surface-muted">
                  <FileQuestion className="h-5 w-5 opacity-60" strokeWidth={1.5} />
                </span>
                <span className="text-sm">{emptyLabel}</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export type CalcSummaryRow = {
  label: string;
  value: ReactNode;
  formula?: string;
};

export function CalcSummary({
  className,
  rows,
}: {
  className?: string;
  rows: CalcSummaryRow[];
}) {
  return (
    <div className={cn(urnDetailsTheme.calcSummaryShell, className)}>
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`} className={urnDetailsTheme.calcSummaryItem}>
          <p className={urnDetailsTheme.calcSummaryLabel}>{row.label}</p>
          {row.formula ? <p className={urnDetailsTheme.calcSummaryFormula}>{row.formula}</p> : null}
          <p className={urnDetailsTheme.calcSummaryValue}>{row.value}</p>
        </div>
      ))}
    </div>
  );
}

export function CalcSummarySingle({
  label,
  value,
  formula,
  className,
}: {
  label: string;
  value: ReactNode;
  formula?: string;
  className?: string;
}) {
  return (
    <CalcSummary
      className={className}
      rows={[{ label, value, formula }]}
    />
  );
}
