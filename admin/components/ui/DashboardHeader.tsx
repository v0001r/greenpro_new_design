"use client";

import { ChevronDown, ChevronLeft, Menu, Search } from "lucide-react";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { UserProfileDropdown } from "./UserProfileDropdown";
import { useAdminLayout } from "./AdminLayoutContext";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";

export function DashboardHeader() {
  const { collapsed, setCollapsed, setMobileOpen } = useAdminLayout();

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-border-subtle bg-background px-3 shadow-[var(--shadow-ds-xs)] sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className={cn(motion.iconBtn, "h-9 w-9 min-h-0 min-w-0 md:hidden")}
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={cn(motion.iconBtn, "hidden h-9 w-9 min-h-0 min-w-0 md:inline-grid")}
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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
        <NotificationsDropdown variant="vendor" />
        <UserProfileDropdown variant="vendor" />
      </div>
    </header>
  );
}
