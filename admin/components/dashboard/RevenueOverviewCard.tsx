"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { RevenueWeeklyComparisonWidget } from "@/lib/adminDashboardRevenueApi";
import { formatRevenueInr } from "@/lib/adminDashboardRevenueApi";
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

export function RevenueOverviewCard({
  weeklyComparison,
  loading,
  periodSelect,
  className,
  chartHeight = 280,
  gradientId = "revenueOverviewGrad",
}: {
  weeklyComparison: RevenueWeeklyComparisonWidget;
  loading?: boolean;
  periodSelect?: React.ReactNode;
  className?: string;
  chartHeight?: number;
  gradientId?: string;
}) {
  const chartData = useMemo(
    () =>
      weeklyComparison.buckets.map((b) => ({
        week: b.week,
        revenue: b.currentAmount,
      })),
    [weeklyComparison.buckets]
  );

  const hasData = chartData.some((d) => d.revenue > 0);
  const emptyMsg = loading ? "Loading…" : "No revenue data for this period.";

  return (
    <ChartShell
      fillHeight
      title="Revenue Overview"
      subtitle="Registration, certification & renewal"
      headerRight={periodSelect}
      className={cn(className)}
    >
      <ChartFrame height={chartHeight}>
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ) : !hasData ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">{emptyMsg}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#27AE60" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#27AE60" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="week" tick={dashboardChartAxisTick} axisLine={false} tickLine={false} />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={(v) => formatRevenueInr(Number(v))}
              />
              <Tooltip
                contentStyle={dashboardChartTooltipStyle}
                cursor={chartHoverProps.cursor}
                formatter={(value) => [formatRevenueInr(Number(value ?? 0)), "Revenue"]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#27AE60"
                strokeWidth={3}
                fill={`url(#${gradientId})`}
                name="Revenue"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </ChartShell>
  );
}
