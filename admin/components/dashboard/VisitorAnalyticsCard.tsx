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
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
} from "@/lib/adminDashboardUi";
import {
  formatVisitorAnalyticsAxis,
  formatVisitorAnalyticsTooltip,
  VISITOR_SERIES_ORDER,
  visitorAnalyticsYAxisConfig,
  type VisitorAnalyticsSeries,
  type VisitorAnalyticsWidget,
} from "@/lib/visitorAnalyticsApi";
import { cn } from "@/lib/cn";

const CHART_H = 280;

/** Hub reference palette — matches attachment exactly. */
const HUB_SERIES_COLORS: Record<string, string> = {
  visitors: "#27AE60",
  pageViews: "#3498DB",
  signUps: "#9B59B6",
};

const HUB_LINE_STYLES: Record<
  (typeof VISITOR_SERIES_ORDER)[number],
  { strokeWidth: number; animationBegin: number }
> = {
  visitors: { strokeWidth: 2.5, animationBegin: 0 },
  pageViews: { strokeWidth: 2, animationBegin: 200 },
  signUps: { strokeWidth: 2, animationBegin: 400 },
};

function resolveSeriesColor(series: VisitorAnalyticsSeries): string {
  return HUB_SERIES_COLORS[series.key] ?? series.color;
}

function orderedSeries(series: VisitorAnalyticsSeries[]): VisitorAnalyticsSeries[] {
  const order = VISITOR_SERIES_ORDER as readonly string[];
  return [...series].sort((a, b) => {
    const ai = order.indexOf(a.key);
    const bi = order.indexOf(b.key);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
}

export function VisitorAnalyticsCard({
  data,
  loading,
  className,
}: {
  data: VisitorAnalyticsWidget;
  loading?: boolean;
  className?: string;
}) {
  const series = orderedSeries(data.series);
  const yAxis = visitorAnalyticsYAxisConfig(data.yAxis.suggestedMax);
  const hasData = data.chart.some((row) =>
    series.some((s) => {
      const value = row[s.key as keyof typeof row];
      return typeof value === "number" && value > 0;
    })
  );
  const emptyMsg = loading ? "Loading…" : "No visitor analytics data for this period.";

  return (
    <ChartShell
      fillHeight
      title={data.title}
      subtitle={data.subtitle}
      className={cn(className)}
    >
      <ChartFrame height={CHART_H}>
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ) : !hasData ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            {emptyMsg}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="label"
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={dashboardChartAxisTick}
                axisLine={false}
                tickLine={false}
                width={48}
                domain={yAxis.domain}
                ticks={yAxis.ticks}
                allowDecimals={false}
                tickFormatter={formatVisitorAnalyticsAxis}
              />
              <Tooltip
                contentStyle={dashboardChartTooltipStyle}
                cursor={chartHoverProps.cursor}
                formatter={(value, name) => [
                  formatVisitorAnalyticsTooltip(Number(value ?? 0)),
                  String(name ?? ""),
                ]}
              />
              <Legend
                align="center"
                verticalAlign="bottom"
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                iconType="circle"
                iconSize={8}
              />
              {series.map((item) => {
                const style =
                  HUB_LINE_STYLES[item.key as (typeof VISITOR_SERIES_ORDER)[number]] ??
                  HUB_LINE_STYLES.visitors;
                return (
                  <Line
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    stroke={resolveSeriesColor(item)}
                    strokeWidth={style.strokeWidth}
                    dot={false}
                    name={item.label}
                    isAnimationActive
                    animationBegin={style.animationBegin}
                    animationDuration={1200}
                    activeDot={chartHoverProps.activeDot}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </ChartShell>
  );
}
