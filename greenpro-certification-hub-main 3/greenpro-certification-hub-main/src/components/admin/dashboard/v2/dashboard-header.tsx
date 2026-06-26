"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PERIOD_TABS } from "./data";
import { useDashboardData } from "./dashboard-data-provider";

export function DashboardV2Header() {
  const [period, setPeriod] = useState<string>("Month");
  const { platformOverview, kpiCards } = useDashboardData();
  const revenue = platformOverview.find((s) => s.id === "revenue")?.value ?? "—";
  const eois = platformOverview.find((s) => s.id === "eois")?.value ?? "—";
  const certified = kpiCards.find((k) => k.id === "certified")?.value ?? 0;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Certification, registration, and renewal performance.
        </p>
        <p className="mt-2 text-[12px] text-gray-400">
          {eois} applications · {certified} certified · {revenue} collected
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center rounded-xl border border-gray-200 bg-white p-1 shadow-sm transition-shadow hover:shadow-md">
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPeriod(tab)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all",
                period === tab
                  ? "bg-[#27AE60] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 rounded-xl border-gray-200 bg-white shadow-sm transition-all hover:border-[#27AE60]/30 hover:shadow-md"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filter
        </Button>
      </div>
    </div>
  );
}
