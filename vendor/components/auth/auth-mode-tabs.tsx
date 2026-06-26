'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { stripVendorBasePath } from '@/lib/publicPath';

const TABS = [
  { href: '/login', label: 'Sign in' },
  { href: '/signup', label: 'Sign up' },
] as const;

export function AuthModeTabs({ disabled }: { disabled?: boolean }) {
  const pathname = stripVendorBasePath(usePathname() ?? '/');

  return (
    <div className="relative mb-6 grid grid-cols-2 rounded-xl bg-[var(--auth-surface-muted)] p-1">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            onClick={(e) => {
              if (disabled) e.preventDefault();
            }}
            className={cn(
              'relative z-10 rounded-lg py-2.5 text-center text-sm font-semibold transition-colors duration-200',
              active ? 'text-[var(--auth-foreground)]' : 'text-[var(--auth-muted-foreground)] hover:text-[var(--auth-foreground)]',
              disabled && !active ? 'pointer-events-none opacity-50' : undefined,
            )}
          >
            {tab.label}
          </Link>
        );
      })}
      <span
        className={cn(
          'absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-[var(--shadow-xs)] transition-transform duration-300 ease-out',
          pathname === '/signup' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-1',
        )}
        aria-hidden
      />
    </div>
  );
}
