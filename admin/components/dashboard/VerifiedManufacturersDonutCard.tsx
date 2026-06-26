"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { DashboardAnalyticsWidgetData } from "@/lib/dashboardAnalyticsApi";
import { dashboardChartTooltipStyle } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const VERIFIED_COLOR = "#27AE60";
const UNVERIFIED_COLOR = "#E5E7EB";
const CHART_H = 260;

function sliceFromData(data: DashboardAnalyticsWidgetData | null) {
  const chart = data?.chart ?? [];
  const totals = data?.totals ?? {};

  const verifiedRow = chart.find((s) => s.key.trim().toLowerCase() === "verified");
  const unverifiedRow = chart.find((s) => s.key.trim().toLowerCase() === "unverified");

  const verifiedCount =
    (Number.isFinite(totals.verified) ? totals.verified : 0) || verifiedRow?.count || 0;
  const unverifiedCount =
    (Number.isFinite(totals.unverified) ? totals.unverified : 0) || unverifiedRow?.count || 0;

  const total = verifiedCount + unverifiedCount;
  if (total <= 0) return { slices: [], verifiedPct: 0 };

  const verifiedPct = Math.round((verifiedCount / total) * 100);
  const unverifiedPct = 100 - verifiedPct;

  return {
    verifiedPct,
    slices: [
      {
        name: verifiedRow?.label || "Verified",
        value: verifiedPct,
        count: verifiedCount,
        color: VERIFIED_COLOR,
      },
      {
        name: unverifiedRow?.label || "Unverified",
        value: unverifiedPct,
        count: unverifiedCount,
        color: UNVERIFIED_COLOR,
      },
    ],
  };
}

export function VerifiedManufacturersDonutCard({
  data,
  loading,
  className,
}: {
  data: DashboardAnalyticsWidgetData | null;
  loading?: boolean;
  className?: string;
}) {
  const { slices, verifiedPct } = useMemo(() => sliceFromData(data), [data]);
  const hasData = slices.some((s) => s.count > 0);
  const emptyMsg = loading ? "Loading…" : "No manufacturer data.";

  return (
    <ChartShell
      fillHeight
      title="Verified vs Un-verified Vendors"
      subtitle="Manufacturer verification status"
      className={cn(className)}
    >
      {loading ? (
        <div className="flex min-h-[260px] flex-1 items-center justify-center">
          <div className="h-[220px] w-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        </div>
      ) : !hasData ? (
        <div className="flex min-h-[260px] flex-1 items-center justify-center text-sm text-gray-500">
          {emptyMsg}
        </div>
      ) : (
        <>
          <div className="relative">
            <ChartFrame height={CHART_H}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={105}
                    dataKey="value"
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {slices.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={dashboardChartTooltipStyle}
                    formatter={(value, _name, item) => [
                      `${Number(value ?? 0)}% (${item.payload.count})`,
                      "Share",
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartFrame>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                {verifiedPct}%
              </span>
              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Verified
              </span>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-x-6 gap-y-2">
            {slices.map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-gray-600 dark:text-gray-400">{d.name}</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">{d.value}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </ChartShell>
  );
}
