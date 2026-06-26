"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { AdminDashboardRevenueAnalytics } from "@/lib/adminDashboardRevenueApi";
import { formatInrCurrency } from "@/lib/formatInrCurrency";
import { cn } from "@/lib/cn";

const REVENUE_TYPE_ROWS = [
  { key: "certification" as const, label: "Certification", color: "#27AE60" },
  { key: "registration" as const, label: "Registration", color: "#3498DB" },
  { key: "renewal" as const, label: "Renewal", color: "#E67E22" },
];

type RevenueTypeSlice = {
  key: string;
  label: string;
  amount: number;
  percent: number;
  color: string;
};

function buildRevenueTypeSlices(data: AdminDashboardRevenueAnalytics | null): RevenueTypeSlice[] {
  const totals = data?.periodTotals;
  const distribution = data?.distribution;
  const totalRevenue =
    distribution?.totalRevenue ?? totals?.all.amount ?? 0;
  const safeTotal = totalRevenue > 0 ? totalRevenue : 1;

  return REVENUE_TYPE_ROWS.map((row) => {
    const segmentKey = row.key === "renewal" ? "renew" : row.key;
    const segment = distribution?.segments.find((s) => s.key === segmentKey);
    const totalBlock =
      row.key === "certification"
        ? totals?.certification
        : row.key === "registration"
          ? totals?.registration
          : totals?.renewal;

    const amount = totalBlock?.amount ?? segment?.amount ?? 0;
    const percent =
      segment?.percentage != null && segment.percentage > 0
        ? Math.round(segment.percentage)
        : Math.round((amount / safeTotal) * 100);

    return {
      key: row.key,
      label: segment?.label ?? row.label,
      amount,
      percent,
      color: row.color,
    };
  });
}

function RevenueByTypeSkeleton() {
  return (
    <div className="flex min-h-[320px] flex-col justify-center space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
      ))}
    </div>
  );
}

export function RevenueByTypeCard({
  data,
  loading,
  periodSelect,
  className,
}: {
  data: AdminDashboardRevenueAnalytics | null;
  loading?: boolean;
  periodSelect: React.ReactNode;
  className?: string;
}) {
  const slices = useMemo(() => buildRevenueTypeSlices(data), [data]);

  return (
    <ChartShell
      fillHeight
      title="Revenue by Type"
      subtitle="Registration, certification, and renewal"
      headerRight={periodSelect}
      className={cn(className)}
    >
      {loading && !data ? (
        <RevenueByTypeSkeleton />
      ) : (
        <div className="flex min-h-[320px] flex-col justify-center space-y-3">
          {slices.map((slice, i) => (
            <motion.div
              key={slice.key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              whileHover={{ x: 4, scale: 1.01 }}
              className="group rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm transition-shadow duration-300 hover:border-gray-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-950/40 dark:hover:border-gray-700"
            >
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-gray-700 dark:text-gray-300">{slice.label}</span>
                <span className="shrink-0 font-bold text-gray-900 dark:text-gray-100">
                  {formatInrCurrency(slice.amount)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: slice.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(0, slice.percent))}%` }}
                  transition={{ duration: 0.8, delay: i * 0.1 }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-gray-400 dark:text-gray-500">
                {slice.percent}% of total revenue
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </ChartShell>
  );
}
