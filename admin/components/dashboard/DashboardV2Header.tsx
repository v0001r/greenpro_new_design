"use client";

import { SlidersHorizontal } from "lucide-react";
import {
  DASHBOARD_PERIOD_TABS,
  dashboardPeriodTabActiveClass,
  dashboardPeriodTabIdleClass,
} from "@/lib/adminDashboardUi";
import type { DashboardFilterUiState } from "@/lib/dashboardFilterState";
import { cn } from "@/lib/cn";

type Props = {
  filterUi: DashboardFilterUiState;
  activeTab: string;
  onPeriodTab: (tab: (typeof DASHBOARD_PERIOD_TABS)[number]) => void;
  onToggleFilters: () => void;
  filtersOpen: boolean;
  summaryLine?: string;
};

export function DashboardV2Header({
  filterUi,
  activeTab,
  onPeriodTab,
  onToggleFilters,
  filtersOpen,
  summaryLine,
}: Props) {
  void filterUi;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Certification, registration, and renewal performance.
        </p>
        {summaryLine ? (
          <p className="mt-2 text-[12px] text-gray-400 dark:text-gray-500">{summaryLine}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center rounded-xl border border-gray-200 bg-white p-1 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-900">
          {DASHBOARD_PERIOD_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => onPeriodTab(tab)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all",
                activeTab === tab.label ? dashboardPeriodTabActiveClass : dashboardPeriodTabIdleClass
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleFilters}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-[12px] font-medium text-gray-700 shadow-sm transition-all hover:border-[#27AE60]/30 hover:shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200",
            filtersOpen && "border-[#27AE60]/40 ring-1 ring-[#27AE60]/20"
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filter
        </button>
      </div>
    </div>
  );
}
