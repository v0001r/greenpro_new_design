'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { resolveAdminBreadcrumbHref } from '@/lib/adminBreadcrumbRoutes';
import { cn } from '@/lib/cn';

type PortalBreadcrumbsProps = {
  items: string[];
  variant?: 'default' | 'light' | 'dark';
  className?: string;
};

export function PortalBreadcrumbs({
  items,
  variant = 'default',
  className,
}: PortalBreadcrumbsProps) {
  if (!items.length) return null;

  const baseText =
    variant === 'light'
      ? 'text-white/65'
      : variant === 'dark'
        ? 'text-muted-foreground'
        : 'text-muted-foreground';

  const currentText =
    variant === 'light' ? 'font-semibold text-white/90' : 'font-medium text-foreground';

  const linkText =
    variant === 'light'
      ? 'text-white/75 transition-colors hover:text-white'
      : 'transition-colors hover:text-foreground';

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex flex-wrap items-center gap-1 text-xs', baseText, className)}
    >
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        const href = !isLast ? resolveAdminBreadcrumbHref(item) : undefined;

        return (
          <span key={`${item}-${i}`} className="flex items-center gap-1">
            {i > 0 ? <ChevronRight className="h-3 w-3 opacity-50" aria-hidden /> : null}
            {href ? (
              <Link href={href} className={linkText}>
                {item}
              </Link>
            ) : (
              <span className={isLast ? currentText : undefined}>{item}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
