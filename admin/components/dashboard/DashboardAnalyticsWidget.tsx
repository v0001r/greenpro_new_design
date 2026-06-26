"use client";

import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type {
  DashboardAnalyticsChartPoint,
  DashboardAnalyticsWidgetData,
} from "@/lib/adminDashboardAnalyticsApi";

function titleFromKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getDashboardAnalyticsColor(key: string): string {
  const normalized = key.trim().toLowerCase();
  if (
    normalized.includes("certified") ||
    normalized.includes("verified") ||
    normalized.includes("activecertified") ||
    normalized.includes("nonrejected")
  ) {
    return normalized.includes("active") ? "hsl(142, 72%, 36%)" : "hsl(142, 72%, 29%)";
  }
  if (
    normalized.includes("uncertified") ||
    normalized.includes("unverified") ||
    normalized.includes("expired")
  ) {
    return "hsl(40, 95%, 50%)";
  }
  if (normalized.includes("rejected")) {
    return "hsl(0, 84%, 60%)";
  }
  return "hsl(217, 91%, 60%)";
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/80 px-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
      {message}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-12 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="h-12 rounded bg-gray-200 dark:bg-gray-700" />
      </div>
      <div className="h-[220px] rounded bg-gray-200 dark:bg-gray-700" />
    </div>
  );
}

type DashboardAnalyticsWidgetProps = {
  title: string;
  data: DashboardAnalyticsWidgetData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};

export function DashboardAnalyticsWidget({
  title,
  data,
  loading,
  error,
  onRetry,
}: DashboardAnalyticsWidgetProps) {
  const totals = data?.totals ?? {};
  const chart = data?.chart ?? [];
  const tooltipStyle = {
    background: "white",
    border: "1px solid hsl(220,13%,91%)",
    borderRadius: 8,
    fontSize: 12,
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
      <div className="mt-4">
        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            <p>Failed to load widget.</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex items-center rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-700 dark:bg-transparent dark:text-red-200"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {Object.keys(totals).length === 0 ? (
                <div className="col-span-2 rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400">
                  No totals available
                </div>
              ) : (
                Object.entries(totals).map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-md border border-gray-200 bg-gray-50 p-2 dark:border-gray-700 dark:bg-gray-800/40"
                  >
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {titleFromKey(key)}
                    </p>
                    <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                      {Number.isFinite(value) ? value : 0}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4">
              {chart.length === 0 ? (
                <ChartEmpty message="No data available" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={chart.map((point: DashboardAnalyticsChartPoint) => ({
                        ...point,
                        count: Number.isFinite(point.count) ? point.count : 0,
                      }))}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {chart.map((entry) => (
                        <Cell key={entry.key} fill={getDashboardAnalyticsColor(entry.key)} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
