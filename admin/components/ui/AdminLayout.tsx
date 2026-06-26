"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { AdminLayoutContext } from "@/components/ui/AdminLayoutContext";
import AdminSidebar from "@/components/layout/AdminSidebar";
import { DashboardHeader } from "@/components/ui/DashboardHeader";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarOffset = collapsed
    ? "pl-0 md:pl-[var(--sidebar-width-compact)]"
    : "pl-0 md:pl-[var(--sidebar-width)]";

  return (
    <AdminLayoutContext.Provider
      value={{ collapsed, setCollapsed, mobileOpen, setMobileOpen }}
    >
      <div className="flex h-dvh min-h-0 w-full min-w-0 max-w-full overflow-x-hidden bg-background">
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
        ) : null}

        <AdminSidebar />

        <div
          className={cn(
            "flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300",
            sidebarOffset
          )}
        >
          <DashboardHeader />
          <main
            id="dashboard-main-scroll"
            className="scroll-pane dashboard-main-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-background"
          >
            <div className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col px-4 pb-6 pt-3 sm:px-5 sm:pt-4">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminLayoutContext.Provider>
  );
}
