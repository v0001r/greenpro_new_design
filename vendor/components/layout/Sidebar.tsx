'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  Package,
  FileText,
  Receipt,
  Award,
  RotateCcw,
  Users,
  User,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { GreenProBrand } from '@/components/brand/greenpro-brand';
import { Tooltip } from '@/components/ui/Tooltip';
import { vendorService } from '@/services/vendor.service';
import { cn } from '@/lib/cn';
import { stripVendorBasePath } from '@/lib/publicPath';
import { isVendorMainSidebarAccessible } from '@/lib/vendorProfile';
import { VENDOR_PROFILE_ACCESS_REFRESH_EVENT } from '@/lib/vendorNavEvents';
import { useAuth } from '@/context/AuthContext';
import { useVendorNavGate } from '@/context/VendorNavGateContext';
import { useVendorLayout } from '@/components/layout/VendorLayoutContext';

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { title: string; url: string }[];
  skipNavLock?: boolean;
};

type NavSection = {
  label: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [{ title: 'Dashboard', url: '/dashboard', icon: LayoutGrid }],
  },
  {
    label: 'Certification',
    items: [
      {
        title: 'Product Registration',
        url: '/product-registration',
        icon: Package,
        children: [
          { title: 'Single Product', url: '/product-registration/single' },
          { title: 'Multiple Product', url: '/product-registration/multiple' },
        ],
      },
      { title: 'URN Management', url: '/eoi-list', icon: FileText },
      { title: 'Payment History', url: '/payment-history', icon: Receipt },
      { title: 'Certified Products', url: '/certified-products', icon: Award },
      { title: 'Renew Certification', url: '/renew-certification', icon: RotateCcw },
    ],
  },
  {
    label: 'Organization',
    items: [{ title: 'Employees', url: '/team-members', icon: Users }],
  },
  {
    label: 'Account',
    items: [
      {
        title: 'Profile',
        url: '/profile',
        icon: User,
        skipNavLock: true,
        children: [
          { title: 'Edit Profile', url: '/profile/edit' },
          { title: 'Change Password', url: '/profile/change-password' },
        ],
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

function navItemClass(active: boolean, disabled: boolean) {
  return cn(
    'vendor-sidebar-nav-item group',
    active && !disabled && 'vendor-sidebar-nav-item-active',
    disabled && 'vendor-sidebar-nav-item-disabled'
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const routePath = stripVendorBasePath(pathname);
  const [urnDetailsFrom, setUrnDetailsFrom] = useState<string | null>(null);
  const { logout } = useAuth();
  const { requireProfileShellLock, setRequireProfileShellLock } = useVendorNavGate();
  const { collapsed, mobileOpen, setMobileOpen } = useVendorLayout();
  const [isMainNavUnlocked, setIsMainNavUnlocked] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [openMenus, setOpenMenus] = useState<string[]>([]);
  const requireProfileShellLockRef = useRef(requireProfileShellLock);
  const isMainNavUnlockedRef = useRef(isMainNavUnlocked);
  const vendorAccessFetchSeq = useRef(0);
  requireProfileShellLockRef.current = requireProfileShellLock;
  isMainNavUnlockedRef.current = isMainNavUnlocked;

  const loadVendorAccess = useCallback(
    async (bumpLoading: boolean) => {
      const seq = ++vendorAccessFetchSeq.current;
      if (bumpLoading) {
        setIsLoadingStatus((prevLoading) => {
          if (isMainNavUnlockedRef.current && !requireProfileShellLockRef.current) {
            return prevLoading;
          }
          return true;
        });
      }
      try {
        const response = await vendorService.getProfile();
        if (seq !== vendorAccessFetchSeq.current) return;
        setIsMainNavUnlocked(isVendorMainSidebarAccessible(response));
      } catch (error) {
        console.error('Failed to fetch vendor status:', error);
        if (seq !== vendorAccessFetchSeq.current) return;
        setIsMainNavUnlocked(false);
      } finally {
        if (seq === vendorAccessFetchSeq.current) {
          setIsLoadingStatus(false);
          setRequireProfileShellLock(false);
        }
      }
    },
    [setRequireProfileShellLock]
  );

  const isActive = (url: string) => {
    if (routePath.startsWith('/urn-details/')) {
      if (url === '/certified-products' && urnDetailsFrom === 'certified-products') return true;
      if (url === '/eoi-list' && urnDetailsFrom !== 'certified-products') return true;
    }
    return routePath === url || routePath.startsWith(url + '/');
  };

  useEffect(() => {
    if (!routePath.startsWith('/urn-details/')) {
      setUrnDetailsFrom(null);
      return;
    }
    const from = new URLSearchParams(window.location.search).get('from');
    setUrnDetailsFrom(from);
  }, [pathname, routePath]);

  useEffect(() => {
    void loadVendorAccess(true);
  }, [pathname, loadVendorAccess]);

  useEffect(() => {
    const onRefresh = () => {
      void loadVendorAccess(false);
    };
    window.addEventListener(VENDOR_PROFILE_ACCESS_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(VENDOR_PROFILE_ACCESS_REFRESH_EVENT, onRefresh);
  }, [loadVendorAccess]);

  useEffect(() => {
    const activeParent = ALL_NAV_ITEMS.find(
      (item) =>
        item.children &&
        item.children.length > 0 &&
        item.children.some((child) => isActive(child.url))
    );
    if (!activeParent) return;
    setOpenMenus((prev) =>
      prev.includes(activeParent.title) ? prev : [...prev, activeParent.title]
    );
  }, [pathname, routePath]);

  const toggleMenu = (title: string) => {
    setOpenMenus((prev) =>
      prev.includes(title) ? prev.filter((m) => m !== title) : [...prev, title]
    );
  };

  const isItemDisabled = (item: NavItem) => {
    if (item.skipNavLock) return false;
    if (requireProfileShellLock) return true;
    return isLoadingStatus || !isMainNavUnlocked;
  };

  const disabledNavTitle = requireProfileShellLock
    ? 'Complete your account in Profile (Edit Profile) to unlock the portal.'
    : 'Complete your account in Profile (Edit Profile) to access this section.';

  const closeMobile = () => setMobileOpen(false);

  const sidebarWidth = collapsed ? 'w-[var(--sidebar-width-compact)]' : 'w-[var(--sidebar-width)]';

  const renderNavItem = (item: NavItem) => {
    const hasChildren = item.children && item.children.length > 0;
    const isOpen = openMenus.includes(item.title);
    const hasActiveChild = !!hasChildren && item.children!.some((c) => isActive(c.url));
    const active = isActive(item.url) || hasActiveChild;
    const disabled = isItemDisabled(item);
    const Icon = item.icon;

    if (collapsed) {
      if (hasChildren) {
        return (
          <Tooltip key={item.url} content={disabled ? disabledNavTitle : item.title} side="right">
            <button
              type="button"
              onClick={() => !disabled && toggleMenu(item.title)}
              className={cn(
                'mx-auto flex h-10 w-10 items-center justify-center rounded-md',
                active && !disabled ? 'vendor-sidebar-nav-item-active' : 'text-sidebar-muted hover:bg-active-muted hover:text-active',
                disabled && 'vendor-sidebar-nav-item-disabled'
              )}
              aria-expanded={isOpen}
              disabled={disabled}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </button>
          </Tooltip>
        );
      }

      return (
        <Tooltip key={item.url} content={disabled ? disabledNavTitle : item.title} side="right">
          {disabled ? (
            <span
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-md vendor-sidebar-nav-item-disabled"
              aria-disabled
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </span>
          ) : (
            <Link
              href={item.url}
              onClick={closeMobile}
              className={cn(
                'mx-auto flex h-10 w-10 items-center justify-center rounded-md transition-colors',
                active
                  ? 'vendor-sidebar-nav-item-active'
                  : 'text-sidebar-muted hover:bg-active-muted hover:text-active'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Link>
          )}
        </Tooltip>
      );
    }

    if (hasChildren) {
      return (
        <li key={item.url}>
          <button
            type="button"
            onClick={() => !disabled && toggleMenu(item.title)}
            className={navItemClass(active, disabled)}
            aria-expanded={isOpen}
            disabled={disabled}
            aria-disabled={disabled}
            title={disabled ? disabledNavTitle : undefined}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                active ? 'text-active-foreground' : 'text-sidebar-muted group-hover:text-active'
              )}
              strokeWidth={1.75}
            />
            <span className="min-w-0 flex-1 truncate text-left">{item.title}</span>
            <ChevronDown
              className={cn('h-3.5 w-3.5 shrink-0 transition-transform', isOpen && 'rotate-180')}
            />
          </button>
          {isOpen ? (
            <ul className="mt-0.5 space-y-0.5 border-l border-border-subtle ml-4 pl-2.5">
              {item.children!.map((child) => {
                const childActive = isActive(child.url);
                if (disabled) {
                  return (
                    <li key={child.url}>
                      <span className={cn('vendor-sidebar-child vendor-sidebar-nav-item-disabled')} title={disabledNavTitle}>
                        {child.title}
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={child.url}>
                    <Link
                      href={child.url}
                      onClick={closeMobile}
                      className={cn('vendor-sidebar-child block', childActive && 'vendor-sidebar-child-active')}
                    >
                      {child.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      );
    }

    if (disabled) {
      return (
        <li key={item.url}>
          <span className={navItemClass(active, true)} title={disabledNavTitle} aria-disabled>
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{item.title}</span>
          </span>
        </li>
      );
    }

    return (
      <li key={item.url}>
        <Link href={item.url} onClick={closeMobile} className={navItemClass(active, false)}>
          <Icon
            className={cn('h-4 w-4 shrink-0', active ? 'text-active-foreground' : 'text-sidebar-muted')}
            strokeWidth={1.75}
          />
          <span className="truncate">{item.title}</span>
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        'vendor-sidebar fixed inset-y-0 left-0 z-40 flex flex-col transition-all duration-300',
        sidebarWidth,
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      )}
      aria-label="Main navigation"
    >
      <div
        className={cn(
          'flex h-12 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-2.5 md:px-3',
          collapsed && 'justify-center px-0'
        )}
      >
        <GreenProBrand
          size="sm"
          subtitle={collapsed ? undefined : 'Vendor Suite'}
          compact
          showWordmark={!collapsed}
          className="min-w-0 justify-center md:justify-start"
          wordmarkClassName="text-sm"
          subtitleClassName="text-xs"
        />
      </div>

      <nav
        className={cn(
          'scroll-pane flex-1 overflow-y-auto px-1.5 py-2.5 md:px-2',
          collapsed && 'px-1'
        )}
      >
        {NAV_SECTIONS.map((section, sectionIndex) => (
          <div
            key={section.label}
            className={cn(
              'mb-3 last:mb-0',
              collapsed && sectionIndex > 0 && 'border-t border-sidebar-border/60 pt-2'
            )}
          >
            {!collapsed ? (
              <p className="vendor-sidebar-section-label">{section.label}</p>
            ) : null}
            <ul className={cn('space-y-0.5', collapsed && 'flex flex-col items-center')}>
              {section.items.map(renderNavItem)}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-2">
        {collapsed ? (
          <Tooltip content="Logout" side="right">
            <button
              type="button"
              onClick={logout}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-md font-semibold text-sidebar-foreground transition-colors hover:bg-active-muted hover:text-active"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-md px-2.5 py-2 text-sm font-semibold text-sidebar-foreground transition-colors hover:bg-active-muted hover:text-active md:justify-start"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
}
