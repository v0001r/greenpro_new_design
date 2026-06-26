"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { motion } from "framer-motion";
import type { DashboardAnalyticsWidgetData } from "@/lib/dashboardAnalyticsApi";

const COLOR_BY_KEY: Record<string, string> = {
  certified: "hsl(142 72% 29%)",
  verified: "hsl(142 72% 29%)",
  activeCertified: "hsl(151 66% 38%)",
  nonRejected: "hsl(160 64% 42%)",
  uncertified: "hsl(45 85% 55%)",
  unverified: "hsl(38 92% 50%)",
  expired: "hsl(24 94% 45%)",
  rejected: "hsl(0 84% 60%)",
};

const FALLBACK_COLORS = [
  "hsl(142 72% 29%)",
  "hsl(151 66% 38%)",
  "hsl(160 64% 42%)",
  "hsl(45 85% 55%)",
  "hsl(38 92% 50%)",
  "hsl(24 94% 45%)",
  "hsl(0 84% 60%)",
];

const tooltipStyle = {
  background: "white",
  border: "1px solid hsl(220,13%,91%)",
  borderRadius: 8,
  fontSize: 12,
};

function getColorForKey(key: string, index: number): string {
  const hit = COLOR_BY_KEY[key];
  if (hit) return hit;
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length] ?? "hsl(217 91% 60%)";
}

function prettyTotalKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

export function AnalyticsDonutWidget({
  title,
  data,
  loading,
  error,
  onRetry,
}: {
  title: string;
  data: DashboardAnalyticsWidgetData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const chart = data?.chart ?? [];
  const totals = data?.totals ?? {};
  const hasChartData = chart.some((c) => (c.count ?? 0) > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        {error ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Retry
          </button>
        ) : null}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {Object.keys(totals).length === 0 ? (
          <div className="col-span-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400">
            Totals unavailable
          </div>
        ) : (
          Object.entries(totals).map(([k, v]) => (
            <div
              key={k}
              className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50"
            >
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{prettyTotalKey(k)}</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{Number(v) || 0}</p>
            </div>
          ))
        )}
      </div>

      {loading ? (
        <div className="h-[220px] animate-pulse rounded-md bg-gray-100 dark:bg-gray-800" />
      ) : error ? (
        <div className="flex h-[220px] items-center justify-center rounded-md border border-red-200 bg-red-50 px-4 text-center text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      ) : !hasChartData ? (
        <div className="flex h-[220px] items-center justify-center rounded-md border border-dashed border-gray-200 bg-gray-50 px-4 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
          No data available
        </div>
      ) : (
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chart}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={3}
              >
                {chart.map((entry, idx) => (
                  <Cell key={`${entry.key}-${idx}`} fill={getColorForKey(entry.key, idx)} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
