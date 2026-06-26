"use client";

import type { ReactNode } from "react";
import { Link } from "@/components/Link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard, FolderTree, Layers, BookOpen, Factory,
  CreditCard, Settings, LogOut, ChevronLeft, Menu, Bell, Search,
  ChevronDown, Package, ChevronRight, Newspaper,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/NavLink";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  sidebarShell,
  sidebarHeader,
  sidebarLogoMark,
  sidebarLogoImage,
  sidebarBrand,
  sidebarNavRegion,
  sidebarFooterRegion,
  sidebarNavItem,
  sidebarNavItemActive,
  sidebarNavItemCollapsed,
  sidebarNavItemCollapsedActive,
  sidebarNavChild,
  sidebarNavChildActive,
  sidebarLogout,
  sidebarLogoutCollapsed,
} from "@/lib/sidebar-nav-classes";
import { useEffect, useState } from "react";
import {
  ADMIN_PRODUCTS_BASE,
  isProductNavChildActive,
  PRODUCT_NAV_CHILDREN,
} from "@/lib/admin-product-routes";
import greenproLogo from "@/assets/greenpro-logo.png";

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { title: string; url: string }[];
};

const adminNavItems: NavItem[] = [
  { title: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Categories", url: "/admin/categories", icon: FolderTree },
  { title: "Manage Sectors", url: "/admin/sectors", icon: Layers },
  { title: "Manage Standards", url: "/admin/standards", icon: BookOpen },
  { title: "Manufacturers", url: "/admin/manufacturers", icon: Factory },
  {
    title: "Product",
    url: ADMIN_PRODUCTS_BASE,
    icon: Package,
    children: PRODUCT_NAV_CHILDREN,
  },
  { title: "Payment History", url: "/admin/payments", icon: CreditCard },
  {
    title: "CMS",
    url: "/admin/events",
    icon: Newspaper,
    children: [
      { title: "Events", url: "/admin/events" },
      { title: "Summit", url: "/admin/summit" },
      { title: "Banners", url: "/admin/banners" },
      { title: "Team Members", url: "/admin/team" },
      { title: "Inquiries", url: "/admin/inquiries" },
      { title: "Subscribers List", url: "/admin/subscribers" },
      { title: "Articles", url: "/admin/articles" },
      { title: "Gallery", url: "/admin/gallery" },
    ],
  },
  { title: "Profile", url: "/admin/profile", icon: Settings },
];

const AdminLayout = ({ children }: { children: ReactNode }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [openMenus, setOpenMenus] = useState<string[]>(["CMS"]);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : "";

  useEffect(() => {
    const onProduct =
      pathname.startsWith(ADMIN_PRODUCTS_BASE) ||
      pathname.startsWith("/admin/urns");
    if (onProduct) {
      setOpenMenus((prev) => (prev.includes("Product") ? prev : [...prev, "Product"]));
    }
  }, [pathname]);

  const toggleMenu = (title: string) => {
    setOpenMenus(prev => prev.includes(title) ? prev.filter(m => m !== title) : [...prev, title]);
  };

  const isActive = (url: string) => pathname === url || pathname.startsWith(url + "/");

  const renderNavItem = (item: NavItem) => {
    const hasChildren = item.children && item.children.length > 0;
    const isOpen = openMenus.includes(item.title);
    const active =
      isActive(item.url) ||
      (hasChildren &&
        item.children!.some((c) =>
          item.title === "Product"
            ? isProductNavChildActive(c.url, pathname, search)
            : pathname + search === c.url ||
              pathname === c.url
        )) ||
      (item.title === "Product" &&
        (pathname.startsWith(ADMIN_PRODUCTS_BASE) ||
          pathname.startsWith("/admin/urns") ||
          pathname === "/admin/certified"));

    if (collapsed) {
      return (
        <Tooltip key={item.url} delayDuration={0}>
          <TooltipTrigger asChild>
            <NavLink
              to={item.url}
              className={cn(sidebarNavItemCollapsed, active && sidebarNavItemCollapsedActive)}
              activeClassName={sidebarNavItemCollapsedActive}
            >
              <item.icon className="h-5 w-5 shrink-0" />
            </NavLink>
          </TooltipTrigger>
          <TooltipContent side="right" className="font-medium">{item.title}</TooltipContent>
        </Tooltip>
      );
    }

    if (hasChildren) {
      return (
        <div key={item.url}>
          <button
            onClick={() => toggleMenu(item.title)}
            className={cn(
              sidebarNavItem,
              "w-full",
              active && sidebarNavItemActive
            )}
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" />
            <span className="flex-1 text-left">{item.title}</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isOpen && "rotate-180")} />
          </button>
          <div className={cn("overflow-hidden transition-all duration-200", isOpen ? "max-h-80 opacity-100" : "max-h-0 opacity-0")}>
            <div className="ml-4 mt-1 space-y-0.5 pl-2">
              {item.children!.map((child) => {
                const childActive =
                  item.title === "Product"
                    ? isProductNavChildActive(child.url, pathname, search)
                    : pathname + search === child.url ||
                      pathname === child.url;

                return (
                  <NavLink
                    key={child.url}
                    to={child.url}
                    className={cn(sidebarNavChild, childActive && sidebarNavChildActive)}
                  >
                    <ChevronRight className="h-3 w-3" />
                    <span>{child.title}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    return (
      <NavLink
        key={item.url}
        to={item.url}
        end={item.url === "/admin/dashboard"}
        className={sidebarNavItem}
        activeClassName={sidebarNavItemActive}
      >
        <item.icon className="h-[18px] w-[18px] shrink-0" />
        <span>{item.title}</span>
      </NavLink>
    );
  };

  return (
    <div className="flex min-h-screen w-full bg-white">
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col transition-all duration-300",
        sidebarShell,
        collapsed ? "w-[68px]" : "w-64"
      )}>
        <div className={cn(sidebarHeader, collapsed && "justify-center px-0")}>
          <div className={sidebarLogoMark}>
            <img src={greenproLogo.src} alt="GreenPro" className={sidebarLogoImage} />
          </div>
          {!collapsed && <span className={sidebarBrand}>GreenPro</span>}
        </div>

        <nav className={cn(sidebarNavRegion, collapsed && "flex flex-col items-center px-2")}>
          {adminNavItems.map(renderNavItem)}
        </nav>

        <div className={sidebarFooterRegion}>
          {collapsed ? (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Link to="/" className={sidebarLogoutCollapsed}>
                  <LogOut className="h-5 w-5 shrink-0" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">Logout</TooltipContent>
            </Tooltip>
          ) : (
            <Link to="/" className={sidebarLogout}>
              <LogOut className="h-5 w-5 shrink-0" />
              <span>Logout</span>
            </Link>
          )}
        </div>
      </aside>

      <div className={cn("flex-1 transition-all duration-300", collapsed ? "ml-[68px]" : "ml-64")}>
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-black/[0.06] bg-white/80 backdrop-blur-xl backdrop-saturate-150 px-5 gap-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setCollapsed(!collapsed)} className="text-muted-foreground hover:text-foreground">
              {collapsed ? <Menu className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </Button>
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search..." className="h-9 w-64 pl-9 bg-muted/50 border-0 focus:bg-card focus:border-border" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-muted-foreground hidden sm:block">GreenPro EcoLabel</span>
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">4</span>
            </Button>
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground cursor-pointer hover:bg-primary-hover transition-colors">
              A
            </div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-3.25rem)] bg-[#F2F2F7] p-5">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
