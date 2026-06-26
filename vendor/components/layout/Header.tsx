'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  Menu,
  Plus,
  Search,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useVendorLayout } from '@/components/layout/VendorLayoutContext';
import { cn } from '@/lib/cn';
import { vendorRoute } from '@/lib/publicPath';
import { motion } from '@/lib/motion';

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Header() {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const { collapsed, setCollapsed, setMobileOpen } = useVendorLayout();
  const trimmedName = user?.name?.trim() ?? '';
  const displayName = trimmedName || (loading && isAuthenticated ? 'Loading…' : 'Account');
  const displayEmail = user?.email?.trim() ?? '';
  const initials = userInitials(displayName);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-border-subtle bg-background px-3 shadow-[var(--shadow-ds-xs)] sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className={cn(motion.iconBtn, 'h-9 w-9 min-h-0 min-w-0 md:hidden')}
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={cn(motion.iconBtn, 'hidden h-9 w-9 min-h-0 min-w-0 md:inline-grid')}
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <Menu className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <div className="hidden min-w-0 flex-1 sm:block sm:max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search portal…"
            className="h-9 w-full rounded-md border border-border-subtle bg-surface pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
            aria-label="Search portal"
            disabled
          />
        </div>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Link
          href={vendorRoute('/product-registration/single')}
          className={cn(motion.btnPrimary, 'hidden h-9 px-3.5 text-sm sm:inline-flex')}
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Register Product
        </Link>

        <button
          type="button"
          disabled
          className="relative grid h-9 w-9 cursor-not-allowed place-items-center rounded-md border border-border-subtle text-muted-foreground opacity-60"
          aria-label="Notifications (none)"
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 rounded-md border border-border-subtle py-0.5 pl-0.5 pr-2 transition-colors hover:shadow-[var(--shadow-ds-xs)]"
          >
            <div className="grid h-7 w-7 shrink-0 place-items-center rounded bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </div>
            <div className="hidden text-left lg:block">
              <p className="text-sm font-semibold leading-tight text-foreground">{displayName}</p>
              <p className="text-xs leading-tight text-muted-foreground">Vendor</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-muted-foreground lg:block" />
          </button>

          {dropdownOpen ? (
            <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-border-subtle bg-surface py-2 shadow-[var(--shadow-ds-elevated)]">
              <div className="border-b border-border-subtle px-4 py-3">
                <p className="text-sm font-semibold text-foreground">{displayName}</p>
                {displayEmail ? (
                  <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
                ) : null}
              </div>
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    router.push(vendorRoute('/profile/edit'));
                    setDropdownOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-active-muted"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    router.push(vendorRoute('/profile/change-password'));
                    setDropdownOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-active-muted"
                >
                  Change Password
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
