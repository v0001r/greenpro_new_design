'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';
import type { VendorSidebarTabMeta } from './VendorUrnDetailsSidebar';

export default function VendorUrnDetailsSectionChips({
  tabs,
  activeTab,
  onSelect,
  navigationLocked = false,
}: {
  tabs: VendorSidebarTabMeta[];
  activeTab: string;
  onSelect: (id: string) => void;
  navigationLocked?: boolean;
}) {
  return (
    <div
      className={cn(motion.scrollPane, 'mb-1 flex shrink-0 gap-2 pb-1 lg:hidden')}
      role="tablist"
      aria-label="Certification sections"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const isComplete = tab.reviewVisual === 'approved';
        const Icon = tab.icon;
        const disabled = tab.disabled || navigationLocked;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => {
              if (!disabled && !isActive) onSelect(tab.id);
            }}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200',
              isActive
                ? 'border-active bg-active text-active-foreground shadow-sm'
                : 'border-border-subtle bg-surface text-foreground hover:border-active/25 hover:bg-active-muted/60',
              disabled && 'cursor-not-allowed opacity-45'
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            {isComplete ? (
              <span className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-success text-white">
                <Check className="h-2 w-2" strokeWidth={3} />
              </span>
            ) : (
              <span
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  isActive ? 'bg-active-foreground' : 'bg-muted-foreground/30'
                )}
              />
            )}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
