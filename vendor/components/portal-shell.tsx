'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { PortalBreadcrumbs } from '@/components/ds/portal-breadcrumbs';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  breadcrumb?: string[];
  actions?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-end sm:justify-between',
        compact ? 'mb-3' : 'mb-4',
        motion.pageHeader
      )}
    >
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 ? (
          <PortalBreadcrumbs items={breadcrumb} variant="dark" className="mb-1.5" />
        ) : null}
        <h1
          className={cn(
            'font-bold tracking-tight text-foreground',
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[1.65rem]'
          )}
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-1.5">{actions}</div> : null}
    </div>
  );
}

export function StatusPill({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: 'neutral' | 'pending' | 'success' | 'info' | 'destructive';
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    neutral: 'border border-border-subtle bg-surface text-muted-foreground',
    pending: 'border border-amber-200 bg-surface text-amber-800',
    success: 'border border-emerald-200 bg-surface text-emerald-700',
    info: 'border border-primary/20 bg-surface text-primary',
    destructive: 'border border-red-200 bg-surface text-destructive',
  }[tone];

  const dot = {
    neutral: 'bg-muted-foreground',
    pending: 'bg-amber-500',
    success: 'bg-emerald-500',
    info: 'bg-primary',
    destructive: 'bg-destructive',
  }[tone];

  return (
    <span
      className={cn(
        'inline-flex w-fit max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        styles,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} />
      {children}
    </span>
  );
}

export function DesignLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
