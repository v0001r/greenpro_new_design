"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { RevenueGrowthPoint } from "@/lib/adminDashboardRevenueApi";
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const CHART_H = 280;

function formatGrowthAxis(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "₹0k";
  if (Math.abs(n) >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}

function formatGrowthTooltip(value: number): string {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function RevenueGrowthCard({
  growth,
  loading,
  className,
}: {
  growth: RevenueGrowthPoint[];
  loading?: boolean;
  className?: string;
}) {
  const hasData = growth.some((row) => row.current > 0 || row.previous > 0);
  const emptyMsg = loading ? "Loading…" : "No revenue growth data for this period.";

  return (
    <ChartShell
      fillHeight
      title="Revenue Growth"
      subtitle="Current year vs previous year"
      className={cn(className)}
    >
      <ChartFrame height={CHART_H}>
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ) : !hasData ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">{emptyMsg}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" tick={dashboardChartAxisTick} axisLine={false} tickLine={false} />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={formatGrowthAxis}
              />
              <Tooltip
                contentStyle={dashboardChartTooltipStyle}
                cursor={chartHoverProps.cursor}
                formatter={(value, name) => [
                  formatGrowthTooltip(Number(value ?? 0)),
                  name === "current" ? "Current Year" : "Previous Year",
                ]}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} iconType="circle" iconSize={8} />
              <Line
                type="monotone"
                dataKey="current"
                stroke="#27AE60"
                strokeWidth={2.5}
                dot={false}
                name="Current Year"
                activeDot={chartHoverProps.activeDot}
              />
              <Line
                type="monotone"
                dataKey="previous"
                stroke="#BDC3C7"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                name="Previous Year"
                activeDot={chartHoverProps.activeDot}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </ChartShell>
  );
}
