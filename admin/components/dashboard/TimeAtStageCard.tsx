"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { CertificationTimingTimeAtStage } from "@/lib/certificationTimingApi";
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
  DASHBOARD_GREEN,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const CHART_H = 280;
const DEFAULT_BAR_COLOR = "#3498DB";

export function TimeAtStageCard({
  block,
  loading,
  className,
}: {
  block: CertificationTimingTimeAtStage;
  loading?: boolean;
  className?: string;
}) {
  const chartData = block.stages.map((stage) => ({
    key: stage.key,
    stage: stage.label,
    days: stage.avgDays,
    sampleCount: stage.sampleCount,
  }));

  const hasData = chartData.length > 0;
  const emptyMsg = loading ? "Loading…" : "No time-at-stage data for the selected filters.";

  return (
    <ChartShell
      fillHeight
      title={block.title}
      subtitle={block.subtitle}
      className={cn(className)}
    >
      <ChartFrame height={CHART_H}>
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ) : !hasData ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">{emptyMsg}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="stage" tick={dashboardChartAxisTick} axisLine={false} tickLine={false} />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={32}
                tickFormatter={(v) => `${v}d`}
              />
              <Tooltip
                contentStyle={dashboardChartTooltipStyle}
                cursor={chartHoverProps.cursor}
                formatter={(value, _name, item) => {
                  const sampleCount = item?.payload?.sampleCount;
                  const suffix =
                    sampleCount != null && sampleCount > 0 ? ` (${sampleCount} products)` : "";
                  return [`${Number(value ?? 0)} days${suffix}`, "Avg. time"];
                }}
              />
              <Bar
                dataKey="days"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
                activeBar={chartHoverProps.barActiveStyle}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.key}
                    fill={entry.key === "certified" ? DASHBOARD_GREEN : DEFAULT_BAR_COLOR}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </ChartShell>
  );
}
