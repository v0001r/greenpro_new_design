"use client";

import { useMemo } from "react";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import type { RevenueWeeklyComparisonWidget } from "@/lib/adminDashboardRevenueApi";
import { formatRevenueInr } from "@/lib/adminDashboardRevenueApi";
import { REVENUE_TYPE_COLORS } from "@/lib/revenueAnalyticsColors";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import {
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
  dashboardPeriodTabActiveClass,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const CURRENT_COLOR = REVENUE_TYPE_COLORS.registration;
const PREVIOUS_COLOR = "hsl(220, 9%, 65%)";

type Props = {
  weeklyComparison: RevenueWeeklyComparisonWidget;
  loading?: boolean;
  periodSelect: React.ReactNode;
  className?: string;
};

function ChartSkeleton() {
  return <div className="h-[280px] w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />;
}

export function WeeklyRevenueComparisonCard({
  weeklyComparison,
  loading,
  periodSelect,
  className,
}: Props) {
  const chartData = useMemo(
    () =>
      weeklyComparison.buckets.map((b) => ({
        week: b.week,
        current: b.currentAmount,
        previous: b.previousAmount,
      })),
    [weeklyComparison.buckets]
  );

  const hasData =
    !loading &&
    chartData.some((d) => d.current > 0 || d.previous > 0);

  return (
    <ChartShell
      title="Weekly revenue comparison"
      subtitle="Current period vs previous period"
      headerRight={periodSelect}
      className={cn(className)}
      fillHeight
    >
      <div className="mb-4 inline-flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
        <span className={cn("rounded-md px-3 py-1.5 text-xs font-medium", dashboardPeriodTabActiveClass)}>
          Revenue
        </span>
      </div>

        {loading ? (
          <ChartSkeleton />
        ) : !hasData ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            No weekly comparison data for this period
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-center gap-6 text-xs">
              <span className="inline-flex items-center gap-2 text-gray-700 dark:text-gray-300">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: CURRENT_COLOR }}
                  aria-hidden
                />
                {weeklyComparison.currentPeriodLabel}
              </span>
              <span className="inline-flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <span
                  className="h-0 w-4 border-t-2 border-dashed"
                  style={{ borderColor: PREVIOUS_COLOR }}
                  aria-hidden
                />
                {weeklyComparison.previousPeriodLabel}
              </span>
            </div>
            <div className="h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueCurrentFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CURRENT_COLOR} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={CURRENT_COLOR} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={dashboardChartGrid} vertical={false} />
                  <XAxis
                    dataKey="week"
                    tick={dashboardChartAxisTick}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={dashboardChartAxisTick}
                    tickFormatter={(v) => formatRevenueInr(Number(v))}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    contentStyle={dashboardChartTooltipStyle}
                    formatter={(value, name) => [
                      formatRevenueInr(Number(value ?? 0)),
                      name === "current"
                        ? weeklyComparison.currentPeriodLabel
                        : weeklyComparison.previousPeriodLabel,
                    ]}
                  />
                  <Legend wrapperStyle={{ display: "none" }} />
                  <Area
                    type="monotone"
                    dataKey="current"
                    stroke="none"
                    fill="url(#revenueCurrentFill)"
                    legendType="none"
                  />
                  <Line
                    type="monotone"
                    dataKey="current"
                    name="current"
                    stroke={CURRENT_COLOR}
                    strokeWidth={3}
                    dot={{ r: 4, fill: CURRENT_COLOR, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="previous"
                    name="previous"
                    stroke={PREVIOUS_COLOR}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={{ r: 3, fill: PREVIOUS_COLOR, strokeWidth: 0 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
    </ChartShell>
  );
}
