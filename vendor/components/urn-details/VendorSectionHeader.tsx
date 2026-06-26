'use client';

import { ChevronDown, FileText, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export default function VendorSectionHeader({
  title,
  expanded,
  onToggle,
  icon: Icon = FileText,
  disabled = false,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        'flex w-full items-center justify-between gap-3 bg-primary-soft/30 px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-primary-soft/45 disabled:cursor-not-allowed disabled:opacity-60'
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-surface-muted text-primary">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
        <span className="text-left">{title}</span>
      </div>
      <ChevronDown
        className={cn(
          'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
          expanded ? 'rotate-180' : 'rotate-0'
        )}
        aria-hidden
      />
    </button>
  );
}
