"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { dashboardUi, SECTION_META } from "./dashboard-ui";

export const DASHBOARD_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "product-categories", label: "Categories" },
  { id: "online-products", label: "Online Products" },
  { id: "manufacturers", label: "Manufacturers" },
  { id: "certified-products", label: "Certified" },
  { id: "expired-products", label: "Expired" },
  { id: "rejected-products", label: "Rejected" },
  { id: "revenue", label: "Revenue" },
] as const;

export function DashboardSectionNav() {
  const [activeId, setActiveId] = useState("overview");

  useEffect(() => {
    const ids = DASHBOARD_SECTIONS.map((s) => s.id);
    const observers: IntersectionObserver[] = [];

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(id);
        },
        { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const NavLinks = ({ vertical }: { vertical?: boolean }) => (
    <>
      {DASHBOARD_SECTIONS.map((section) => {
        const meta = SECTION_META[section.id];
        const active = activeId === section.id;
        return (
          <a
            key={section.id}
            href={`#${section.id}`}
            className={cn(
              vertical ? dashboardUi.navItem : "shrink-0 rounded-full px-3.5 py-2 text-[12px] font-medium transition-all",
              vertical
                ? active && dashboardUi.navItemActive
                : active
                  ? "bg-[#15803D] text-white shadow-sm"
                  : "text-[#6B7280] hover:bg-white hover:text-[#1C1C1E]"
            )}
          >
            {vertical && meta && (
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                style={{
                  backgroundColor: active ? `${meta.accent}18` : "#F3F4F6",
                  color: active ? meta.accent : "#9CA3AF",
                }}
              >
                {meta.number}
              </span>
            )}
            {section.label}
          </a>
        );
      })}
    </>
  );

  return (
    <aside className={dashboardUi.navSidebar} aria-label="Dashboard sections">
      <div className={dashboardUi.navSidebarInner}>
        <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
          Jump to
        </p>
        <NavLinks vertical />
      </div>
    </aside>
  );
}

export function DashboardSectionNavMobile() {
  const [activeId, setActiveId] = useState("overview");

  useEffect(() => {
    const ids = DASHBOARD_SECTIONS.map((s) => s.id);
    const observers: IntersectionObserver[] = [];

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(id);
        },
        { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <nav
      className="flex gap-1.5 overflow-x-auto rounded-[16px] border border-black/[0.04] bg-white p-2 shadow-sm scrollbar-none"
      aria-label="Dashboard sections"
    >
      {DASHBOARD_SECTIONS.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          className={cn(
            "shrink-0 rounded-full px-3.5 py-2 text-[12px] font-medium transition-all",
            activeId === section.id
              ? "bg-[#15803D] text-white shadow-sm"
              : "text-[#6B7280] hover:bg-[#F2F2F7]"
          )}
        >
          {section.label}
        </a>
      ))}
    </nav>
  );
}
