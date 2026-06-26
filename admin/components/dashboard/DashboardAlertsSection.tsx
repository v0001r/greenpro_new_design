"use client";

import { motion } from "framer-motion";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { DashboardOverviewAlert } from "@/lib/adminDashboardOverviewApi";
import { cn } from "@/lib/cn";

const SEVERITY_STYLES: Record<
  DashboardOverviewAlert["severity"],
  { border: string; dot: string }
> = {
  info: { border: "border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30", dot: "bg-blue-500" },
  warning: {
    border: "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30",
    dot: "bg-amber-500",
  },
  danger: {
    border: "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30",
    dot: "bg-red-500",
  },
  success: {
    border: "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30",
    dot: "bg-emerald-500",
  },
};

export function DashboardAlertsSection({
  alerts,
  loading,
}: {
  alerts: DashboardOverviewAlert[];
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="h-40 animate-pulse rounded-2xl border border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900" />
    );
  }

  if (!alerts.length) return null;

  return (
    <ChartShell fillHeight title="Alerts & Actions" subtitle="Items requiring your attention">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {alerts.map((alert, i) => {
          const style = SEVERITY_STYLES[alert.severity];
          return (
            <motion.div
              key={alert.key}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.08 }}
              className={cn(
                "flex items-center justify-between rounded-xl border p-4",
                style.border
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} />
                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{alert.label}</span>
              </div>
              {alert.count > 0 ? (
                <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:bg-gray-900/80 dark:text-gray-300">
                  {alert.count}
                </span>
              ) : null}
            </motion.div>
          );
        })}
      </div>
    </ChartShell>
  );
}
