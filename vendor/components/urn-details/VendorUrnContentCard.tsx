'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { urnDetailsTheme } from './urnDetailsTheme';

export function VendorUrnContentCard({
  title,
  icon,
  children,
  className,
  headerExtra,
}: {
  title?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  headerExtra?: ReactNode;
}) {
  return (
    <div className={cn(urnDetailsTheme.contentCard, className)}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold text-gray-900">
            {icon}
            {title}
          </h3>
          {headerExtra}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function VendorUrnSummaryMetric({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className={urnDetailsTheme.summaryCard}>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-lg font-bold text-gray-900">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-gray-500">{sub}</p> : null}
    </div>
  );
}

export function VendorUrnSummaryMetricGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">{children}</div>;
}
