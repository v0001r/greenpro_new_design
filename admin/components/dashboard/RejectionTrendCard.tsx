"use client";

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
import { dashboardChartAxisTick, dashboardChartGrid } from "@/lib/adminDashboardUi";
import {
  rejectionTrendYAxisConfig,
  type RejectionTrendWidget,
} from "@/lib/rejectionTrendApi";
import { cn } from "@/lib/cn";

const REJECTION_RED = "#E74C3C";
const REJECTION_CHART_H = 280;

const rejectionTrendTooltipStyle = {
  background: "#FFFFFF",
  border: "1px solid rgba(0,0,0,0.06)",
  borderRadius: 10,
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
  padding: "8px 12px",
} as const;

const rejectionTrendCursor = {
  stroke: "rgba(0,0,0,0.12)",
  strokeWidth: 1,
  strokeDasharray: "4 4",
} as const;

const rejectionTrendActiveDot = {
  r: 5,
  fill: REJECTION_RED,
  stroke: REJECTION_RED,
  strokeWidth: 0,
} as const;

function formatRejectionYTick(value: number): string {
  if (Number.isInteger(value)) return String(value);
  const text = value.toFixed(2);
  return text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

function RejectionTrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const count = payload[0]?.value ?? 0;

  return (
    <div style={rejectionTrendTooltipStyle}>
      <p className="text-[13px] font-medium text-gray-700 dark:text-gray-200">{label}</p>
      <p className="mt-1 text-[13px] font-medium" style={{ color: REJECTION_RED }}>
        Rejected : {count}
      </p>
    </div>
  );
}

function ChartEmpty({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-[220px] items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/80 px-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400",
        className
      )}
    >
      {message}
    </div>
  );
}

export function RejectionTrendCard({
  data,
  loading,
  className,
}: {
  data: RejectionTrendWidget;
  loading?: boolean;
  className?: string;
}) {
  const yAxis = rejectionTrendYAxisConfig(data.yAxis.suggestedMax);

  return (
    <ChartShell
      title={data.title}
      subtitle={data.subtitle}
      fillHeight
      className={className}
    >
      {loading ? (
        <ChartEmpty message="Loading…" className="h-full min-h-0 flex-1" />
      ) : data.chart.length === 0 ? (
        <ChartEmpty message="No rejection trend data." className="h-full min-h-0 flex-1" />
      ) : (
        <ChartFrame height={REJECTION_CHART_H}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.chart}
              margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
            >
              <defs>
                <linearGradient id="rejectionTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={REJECTION_RED} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={REJECTION_RED} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="label"
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                padding={{ left: 0, right: 0 }}
              />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={36}
                domain={yAxis.domain}
                ticks={yAxis.ticks}
                allowDecimals={yAxis.allowDecimals}
                tickFormatter={formatRejectionYTick}
              />
              <Tooltip
                content={<RejectionTrendTooltip />}
                cursor={rejectionTrendCursor}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke={REJECTION_RED}
                strokeWidth={2}
                fill="url(#rejectionTrendGrad)"
                name="Rejected"
                isAnimationActive
                animationDuration={1200}
                activeDot={rejectionTrendActiveDot}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
    </ChartShell>
  );
}
