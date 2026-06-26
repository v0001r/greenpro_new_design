"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Factory,
  FolderTree,
  Layers,
  LayoutDashboard,
  LogOut,
  Newspaper,
  Package,
  RefreshCcw,
  Settings,
} from "lucide-react";
import { GreenProBrand } from "@/components/brand/greenpro-brand";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAdminLayout } from "@/components/ui/AdminLayoutContext";
import { cn } from "@/lib/cn";
import {
  fetchStaffPermissionContext,
  fetchStaffRoles,
  hasAnyDashboardSectionPermission,
} from "@/lib/rbac";
import { isAdminNavActive } from "@/lib/adminBasePath";
import { logout } from "@/lib/api";

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permissionModule?: string;
  children?: { title: string; url: string; permissionModule?: string }[];
};

const adminNavItems: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, permissionModule: "dashboard" },
  { title: "Categories", url: "/category", icon: FolderTree, permissionModule: "categories" },
  { title: "Manage Sectors", url: "/sectors", icon: Layers, permissionModule: "manage-sectors" },
  { title: "Manage Standards", url: "/manage-standards", icon: BookOpen, permissionModule: "manage-standards" },
  {
    title: "Manufacturers",
    url: "/vendors/verified",
    icon: Factory,
    permissionModule: "manufacturers",
    children: [
      {
        title: "Verified manufacturer",
        url: "/vendors/verified",
        permissionModule: "manufacturers",
      },
      {
        title: "Unverified manufacturer",
        url: "/vendors/unverified",
        permissionModule: "manufacturers",
      },
    ],
  },
  {
    title: "Product",
    url: "/products/un-certified",
    icon: Package,
    permissionModule: "products",
    children: [
      {
        title: "Un-certified Products",
        url: "/products/un-certified",
        permissionModule: "products",
      },
      { title: "Certified Products", url: "/products/certified", permissionModule: "products" },
      { title: "Expired Products", url: "/products/expired", permissionModule: "products" },
      { title: "Rejected Products", url: "/products/rejected", permissionModule: "products" },
      { title: "Test Renewal (Temp)", url: "/products/test-renewal", permissionModule: "products" },
      { title: "Requests", url: "/products/requests", permissionModule: "products" },
    ],
  },
  {
    title: "Renew Products",
    url: "/products/renew",
    icon: RefreshCcw,
    permissionModule: "products",
  },
  {
    title: "Payment History",
    url: "/payment-history",
    icon: CreditCard,
    permissionModule: "payment-history",
  },
  {
    title: "Audit Log",
    url: "/audit-log",
    icon: ClipboardList,
  },
  {
    title: "CMS",
    url: "/events",
    icon: Newspaper,
    permissionModule: "events",
    children: [
      { title: "Events", url: "/events", permissionModule: "events" },
      { title: "Summit", url: "/summit" },
      { title: "Banners", url: "/banners", permissionModule: "banners" },
      { title: "Team Members", url: "/team-management", permissionModule: "team-members" },
      { title: "Inquiries", url: "/contacts", permissionModule: "inquiries" },
      { title: "Subscribers List", url: "/subscribers", permissionModule: "subscriber-list" },
      { title: "Articles", url: "/articles", permissionModule: "articles" },
      { title: "Gallery", url: "/gallery" },
    ],
  },
];

const profileNavItem: NavItem = {
  title: "Profile",
  url: "/profile",
  icon: Settings,
  permissionModule: "profile",
};

function navItemClass(active: boolean) {
  return cn("vendor-sidebar-nav-item group", active && "vendor-sidebar-nav-item-active");
}

export default function AdminSidebar() {
  const [openMenus, setOpenMenus] = useState<string[]>(["CMS"]);
  const [allowedPermissions, setAllowedPermissions] = useState<Set<string> | null>(null);
  const [enforceRbacRoutes, setEnforceRbacRoutes] = useState(false);
  const [authScope, setAuthScope] = useState<"unknown" | "staff" | "other">("unknown");
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const { collapsed, mobileOpen, setMobileOpen } = useAdminLayout();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout({ reason: "manual" });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rawUser = typeof window !== "undefined" ? localStorage.getItem("user") : null;
        const parsedUser = rawUser ? (JSON.parse(rawUser) as Record<string, unknown>) : null;
        const userType = String(parsedUser?.type ?? parsedUser?.role ?? "").toLowerCase().trim();
        const staffLike = userType.includes("staff");
        setAuthScope(staffLike ? "staff" : "other");
        const vendorUserId = String(
          parsedUser?.vendorUserId ??
            parsedUser?.userId ??
            parsedUser?._id ??
            parsedUser?.id ??
            parsedUser?.staffId ??
            ""
        ).trim();
        if (!staffLike) {
          if (cancelled) return;
          setAllowedPermissions(null);
          setEnforceRbacRoutes(false);
          return;
        }
        const permissions = new Set<string>();
        try {
          const ctx = await fetchStaffPermissionContext(vendorUserId || undefined);
          ctx.effectivePermissions.forEach((permission) => {
            const key = String(permission).trim();
            if (key) permissions.add(key);
          });
        } catch {
          const mappings = await fetchStaffRoles(vendorUserId || undefined);
          const effectiveMappings = vendorUserId
            ? mappings.filter((m) => m.vendorUserId === vendorUserId)
            : mappings;
          effectiveMappings.forEach((m) => {
            (m.permissions ?? []).forEach((permission) => {
              const key = String(permission).trim();
              if (key) permissions.add(key);
            });
          });
        }
        if (cancelled) return;
        if (permissions.size > 0 || staffLike) setAllowedPermissions(permissions);
        if (staffLike) setEnforceRbacRoutes(true);
      } catch {
        setAuthScope("other");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasModuleAccess = useMemo(() => {
    return (module?: string) => {
      if (!module) return true;
      if (authScope === "unknown") return false;
      if (authScope === "staff" && !allowedPermissions) return false;
      if (!allowedPermissions) return true;
      if (module === "dashboard") {
        return hasAnyDashboardSectionPermission(allowedPermissions);
      }
      const moduleAliases: Record<string, string[]> = {
        inquiries: ["inquiries", "inquiry", "contacts", "contact"],
      };
      const candidates = moduleAliases[module] ?? [module];
      for (const permission of allowedPermissions) {
        if (
          candidates.some(
            (m) => permission.startsWith(`${m}.`) || permission.startsWith(`${m}:`)
          )
        ) {
          return true;
        }
      }
      return false;
    };
  }, [allowedPermissions, authScope]);

  const moduleForPath = useMemo(() => {
    const rows = [...adminNavItems, profileNavItem].flatMap((item) => {
      const base = item.permissionModule
        ? [{ url: item.url, module: item.permissionModule }]
        : [];
      const children =
        item.children?.flatMap((child) =>
          child.permissionModule ? [{ url: child.url, module: child.permissionModule }] : []
        ) ?? [];
      return [...base, ...children];
    });

    rows.push(
      { url: "/change-password", module: "profile" },
      { url: "/notifications", module: "profile" }
    );

    rows.sort((a, b) => b.url.length - a.url.length);

    return (p: string) => {
      const found = rows.find((row) => isAdminNavActive(p, row.url));
      return found?.module;
    };
  }, []);

  const filteredNavItems: NavItem[] = useMemo(() => {
    const out: NavItem[] = [];
    adminNavItems.forEach((item) => {
      const children = item.children?.filter((child) =>
        hasModuleAccess(child.permissionModule ?? item.permissionModule)
      );
      const itemAllowed =
        hasModuleAccess(item.permissionModule) || (children && children.length > 0);
      if (!itemAllowed) return;
      out.push({
        ...item,
        children,
      });
    });
    return out as NavItem[];
  }, [hasModuleAccess]);

  const filteredProfileNavItem = useMemo((): NavItem | null => {
    if (!hasModuleAccess(profileNavItem.permissionModule)) return null;
    return profileNavItem;
  }, [hasModuleAccess]);

  useEffect(() => {
    if (!enforceRbacRoutes) return;
    const currentModule = moduleForPath(pathname);
    if (!currentModule) return;
    if (hasModuleAccess(currentModule)) return;
    const fallback =
      filteredNavItems.find((item) => item.permissionModule !== "dashboard")?.url ??
      filteredNavItems[0]?.url ??
      "/profile";
    if (pathname !== fallback) {
      router.replace(fallback);
    }
  }, [enforceRbacRoutes, filteredNavItems, hasModuleAccess, moduleForPath, pathname, router]);

  const toggleMenu = (title: string) => {
    setOpenMenus((prev) =>
      prev.includes(title) ? prev.filter((m) => m !== title) : [...prev, title]
    );
  };

  const isActive = (url: string) => isAdminNavActive(pathname, url, { exact: url === "/dashboard" });

  useEffect(() => {
    const activeParent = [...filteredNavItems, ...(filteredProfileNavItem ? [filteredProfileNavItem] : [])].find(
      (item) =>
        item.children &&
        item.children.length > 0 &&
        item.children.some((child) => isAdminNavActive(pathname, child.url))
    );
    if (!activeParent) return;
    setOpenMenus((prev) => (prev.includes(activeParent.title) ? prev : [...prev, activeParent.title]));
  }, [filteredNavItems, filteredProfileNavItem, pathname]);

  const sidebarNavItems = useMemo(() => {
    const items = [...filteredNavItems];
    if (filteredProfileNavItem) items.push(filteredProfileNavItem);
    return items;
  }, [filteredNavItems, filteredProfileNavItem]);

  const closeMobile = () => setMobileOpen(false);
  const sidebarWidth = collapsed ? "w-[var(--sidebar-width-compact)]" : "w-[var(--sidebar-width)]";

  const renderNavItem = (item: NavItem) => {
    const hasChildren = item.children && item.children.length > 0;
    const isOpen = openMenus.includes(item.title);
    const hasActiveChild =
      !!hasChildren && item.children!.some((c) => isAdminNavActive(pathname, c.url));
    const active = isActive(item.url) || hasActiveChild;
    const Icon = item.icon;

    if (collapsed) {
      if (hasChildren) {
        return (
          <Tooltip key={item.url} content={item.title} side="right">
            <button
              type="button"
              onClick={() => toggleMenu(item.title)}
              className={cn(
                "mx-auto flex h-10 w-10 items-center justify-center rounded-md",
                active
                  ? "vendor-sidebar-nav-item-active"
                  : "text-sidebar-muted hover:bg-active-muted hover:text-active"
              )}
              aria-expanded={isOpen}
            >
              <Icon className="h-4 w-4 shrink-0" />
            </button>
          </Tooltip>
        );
      }

      return (
        <Tooltip key={item.url} content={item.title} side="right">
          <Link
            href={item.url}
            onClick={closeMobile}
            className={cn(
              "mx-auto flex h-10 w-10 items-center justify-center rounded-md transition-colors",
              active
                ? "vendor-sidebar-nav-item-active"
                : "text-sidebar-muted hover:bg-active-muted hover:text-active"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
          </Link>
        </Tooltip>
      );
    }

    if (hasChildren) {
      return (
        <li key={item.url}>
          <button
            type="button"
            onClick={() => toggleMenu(item.title)}
            className={navItemClass(active)}
            aria-expanded={isOpen}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                active ? "text-active-foreground" : "text-sidebar-muted group-hover:text-active"
              )}
            />
            <span className="min-w-0 flex-1 truncate text-left">{item.title}</span>
            <ChevronDown
              className={cn("h-3.5 w-3.5 shrink-0 transition-transform", isOpen && "rotate-180")}
            />
          </button>
          {isOpen ? (
            <ul className="mt-0.5 space-y-0.5 border-l border-border-subtle ml-4 pl-2.5">
              {item.children!.map((child) => {
                const childActive = isAdminNavActive(pathname, child.url);
                return (
                  <li key={child.url}>
                    <Link
                      href={child.url}
                      onClick={closeMobile}
                      className={cn("vendor-sidebar-child block", childActive && "vendor-sidebar-child-active")}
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

    return (
      <li key={item.url}>
        <Link href={item.url} onClick={closeMobile} className={navItemClass(active)}>
          <Icon
            className={cn("h-4 w-4 shrink-0", active ? "text-active-foreground" : "text-sidebar-muted")}
          />
          <span className="truncate">{item.title}</span>
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        "vendor-sidebar fixed inset-y-0 left-0 z-40 flex flex-col transition-all duration-300",
        sidebarWidth,
        mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}
      aria-label="Main navigation"
    >
      <div
        className={cn(
          "flex h-12 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-2.5 md:px-3",
          collapsed && "justify-center px-0"
        )}
      >
        <GreenProBrand
          size="sm"
          subtitle={collapsed ? undefined : "Admin Suite"}
          compact
          showWordmark={!collapsed}
          className="min-w-0 justify-center md:justify-start"
          wordmarkClassName="text-sm"
          subtitleClassName="text-xs"
        />
      </div>

      <nav
        className={cn(
          "scroll-pane flex-1 overflow-y-auto px-1.5 py-2.5 md:px-2",
          collapsed && "px-1"
        )}
      >
        <ul className={cn("space-y-0.5", collapsed && "flex flex-col items-center")}>
          {sidebarNavItems.map(renderNavItem)}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-2">
        {collapsed ? (
          <Tooltip content="Logout" side="right">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-md font-semibold text-sidebar-foreground transition-colors hover:bg-active-muted hover:text-active disabled:cursor-not-allowed"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-md px-2.5 py-2 text-sm font-semibold text-sidebar-foreground transition-colors hover:bg-active-muted hover:text-active disabled:cursor-not-allowed md:justify-start"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
}
