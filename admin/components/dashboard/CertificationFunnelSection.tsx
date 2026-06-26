"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { CertificationFunnelWidget } from "@/lib/certificationFunnel";
import { cn } from "@/lib/cn";

export function CertificationFunnelSection({
  funnel,
  loading,
  className,
}: {
  funnel: CertificationFunnelWidget;
  loading?: boolean;
  className?: string;
}) {
  const maxCount = useMemo(
    () => Math.max(...funnel.stages.map((s) => s.count), 1),
    [funnel.stages]
  );

  const hasStages = funnel.stages.length > 0;
  const emptyMsg = loading ? "Loading…" : "No certification funnel data for the selected filters.";

  return (
    <ChartShell
      fillHeight
      title="Certification Funnel"
      subtitle="Application progression through certification stages"
      className={cn(className)}
    >
      {loading ? (
        <div className="flex min-h-[280px] animate-pulse flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 rounded-lg bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      ) : !hasStages ? (
        <div className="flex min-h-[280px] items-center justify-center text-sm text-gray-500">
          {emptyMsg}
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="min-w-0 flex-1 space-y-2">
            {funnel.stages.map((stage, i) => {
              const widthPct = (stage.count / maxCount) * 100;
              return (
                <motion.div
                  key={`${stage.stage}-${i}`}
                  initial={{ opacity: 0, scaleX: 0 }}
                  whileInView={{ opacity: 1, scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.4, 0, 0.2, 1] }}
                  style={{ transformOrigin: "left center" }}
                  whileHover={{ x: 4 }}
                  className="flex items-center gap-3 rounded-lg px-1 py-0.5 transition-colors hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                >
                  <span className="w-36 shrink-0 truncate text-right text-[11px] font-medium text-gray-500 dark:text-gray-400">
                    {stage.stage}
                  </span>
                  <div className="relative h-8 flex-1 overflow-hidden rounded-r-lg bg-gray-50 dark:bg-gray-800/60">
                    <motion.div
                      className="flex h-full items-center px-3 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: stage.color }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${widthPct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: i * 0.06, ease: [0.4, 0, 0.2, 1] }}
                    >
                      {stage.count.toLocaleString()}
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-col justify-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-900/50 lg:w-48">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Avg. Conversion
              </p>
              <p className="mt-1 text-3xl font-bold text-[#27AE60]">{funnel.metrics.conversion}%</p>
            </div>
            <div className="h-px bg-gray-200 dark:bg-gray-700" />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Avg. Time to Certification
              </p>
              <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-gray-100">
                {funnel.metrics.avgDays != null ? funnel.metrics.avgDays : "—"}
                {funnel.metrics.avgDays != null ? (
                  <span className="ml-1 text-lg font-semibold text-gray-500 dark:text-gray-400">d</span>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      )}
    </ChartShell>
  );
}
