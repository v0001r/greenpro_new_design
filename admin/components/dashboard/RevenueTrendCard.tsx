"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { RevenueTrendPoint } from "@/lib/adminDashboardRevenueApi";
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const CHART_H = 280;

function formatTrendAxis(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "₹0k";
  if (Math.abs(n) >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}

function formatTrendTooltip(value: number): string {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function RevenueTrendCard({
  trend,
  loading,
  periodSelect,
  className,
}: {
  trend: RevenueTrendPoint[];
  loading?: boolean;
  periodSelect?: React.ReactNode;
  className?: string;
}) {
  const hasData = trend.some(
    (row) => row.registration > 0 || row.certification > 0 || row.renewal > 0
  );
  const emptyMsg = loading ? "Loading…" : "No revenue trend data for this period.";

  return (
    <ChartShell
      fillHeight
      title="Revenue Trend"
      subtitle="Monthly revenue by type"
      headerRight={periodSelect}
      className={cn(className)}
    >
      <ChartFrame height={CHART_H}>
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ) : !hasData ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">{emptyMsg}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueTrendGradReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#27AE60" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#27AE60" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="revenueTrendGradCert" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3498DB" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#3498DB" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="revenueTrendGradRenew" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E67E22" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#E67E22" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" tick={dashboardChartAxisTick} axisLine={false} tickLine={false} />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={formatTrendAxis}
              />
              <Tooltip
                contentStyle={dashboardChartTooltipStyle}
                cursor={chartHoverProps.cursor}
                formatter={(value, name) => [formatTrendTooltip(Number(value ?? 0)), String(name ?? "")]}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} iconType="circle" iconSize={8} />
              <Area
                type="monotone"
                dataKey="registration"
                stackId="1"
                stroke="#27AE60"
                fill="url(#revenueTrendGradReg)"
                name="Registration"
              />
              <Area
                type="monotone"
                dataKey="certification"
                stackId="1"
                stroke="#3498DB"
                fill="url(#revenueTrendGradCert)"
                name="Certification"
              />
              <Area
                type="monotone"
                dataKey="renewal"
                stackId="1"
                stroke="#E67E22"
                fill="url(#revenueTrendGradRenew)"
                name="Renewal"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </ChartShell>
  );
}
