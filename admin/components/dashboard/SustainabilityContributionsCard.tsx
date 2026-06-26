"use client";

import { motion } from "framer-motion";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { SustainabilityContributionsWidget } from "@/lib/sustainabilityContributionsApi";
import { cn } from "@/lib/cn";

export function SustainabilityContributionsCard({
  data,
  loading,
  className,
}: {
  data: SustainabilityContributionsWidget;
  loading?: boolean;
  className?: string;
}) {
  const emptyMsg = loading ? "Loading…" : "No sustainability contribution data available.";

  return (
    <ChartShell
      fillHeight
      title={data.title}
      subtitle={data.subtitle}
      className={cn(className)}
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse space-y-2 px-2 py-1">
              <div className="flex justify-between">
                <div className="h-4 w-28 rounded bg-gray-100 dark:bg-gray-800" />
                <div className="h-4 w-10 rounded bg-gray-100 dark:bg-gray-800" />
              </div>
              <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex min-h-[220px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          {emptyMsg}
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((item, i) => (
            <motion.div
              key={item.key}
              whileHover={{ x: 4, scale: 1.01 }}
              className="rounded-xl border border-transparent px-2 py-1 transition-colors hover:border-gray-100 hover:bg-gray-50/80 dark:hover:border-gray-800 dark:hover:bg-gray-800/40"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {item.label}
                </span>
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  {item.percent}%
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: item.color }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${item.percent}%` }}
                  viewport={{ once: true }}
                  whileHover={{ filter: "brightness(1.08)" }}
                  transition={{ duration: 1, delay: i * 0.1, ease: [0.4, 0, 0.2, 1] }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </ChartShell>
  );
}
