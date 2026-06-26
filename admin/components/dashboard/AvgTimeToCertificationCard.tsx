"use client";

import { motion } from "framer-motion";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { CertificationTimingAvgTime } from "@/lib/certificationTimingApi";
import { cn } from "@/lib/cn";

export function AvgTimeToCertificationCard({
  block,
  loading,
  className,
}: {
  block: CertificationTimingAvgTime;
  loading?: boolean;
  className?: string;
}) {
  const emptyMsg = loading ? "Loading…" : "No average certification time data available.";

  return (
    <ChartShell fillHeight title={block.title} subtitle={block.subtitle} className={cn(className)}>
      {loading ? (
        <div className="flex min-h-[280px] animate-pulse flex-col items-center justify-center gap-4 px-4">
          <div className="h-16 w-24 rounded-lg bg-gray-100 dark:bg-gray-800" />
          <div className="h-4 w-48 rounded bg-gray-100 dark:bg-gray-800" />
          <div className="flex gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 w-20 rounded-full bg-gray-100 dark:bg-gray-800" />
            ))}
          </div>
        </div>
      ) : block.avgDays == null && block.breakdown.length === 0 ? (
        <div className="flex min-h-[280px] items-center justify-center text-sm text-gray-500">{emptyMsg}</div>
      ) : (
        <div className="flex min-h-[280px] flex-col items-center justify-center py-6">
          <p className="text-6xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            {block.avgDays != null ? block.avgDays : "—"}
            {block.avgDays != null ? (
              <span className="ml-1 text-3xl font-semibold text-gray-400 dark:text-gray-500">d</span>
            ) : null}
          </p>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Average across all certified products
          </p>

          {block.breakdown.length > 0 ? (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {block.breakdown.map((pill) => (
                <motion.div
                  key={pill.key}
                  whileHover={{ scale: 1.06, y: -2 }}
                  className="cursor-default rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-center transition-shadow hover:border-[#27AE60]/30 hover:shadow-md dark:border-gray-700 dark:bg-gray-800/60"
                >
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{pill.label}</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{pill.avgDays}d</p>
                </motion.div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </ChartShell>
  );
}
