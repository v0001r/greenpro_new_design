"use client";

import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { AnimatedCounter } from "./animated-counter";
import { useDashboardData } from "./dashboard-data-provider";

export function FunnelSection() {
  const { funnelStages, funnelMetrics } = useDashboardData();
  const maxCount = Math.max(...funnelStages.map((s) => s.count), 1);

  return (
    <ChartShell
      fillHeight
      title="Certification Funnel"
      subtitle="Application progression through certification stages"
    >
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1 space-y-2">
          {funnelStages.map((stage, i) => {
            const widthPct = (stage.count / maxCount) * 100;
            return (
              <motion.div
                key={stage.stage}
                initial={{ opacity: 0, scaleX: 0 }}
                whileInView={{ opacity: 1, scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.06, ease: [0.4, 0, 0.2, 1] }}
                style={{ transformOrigin: "left center" }}
                whileHover={{ x: 4 }}
                className="flex items-center gap-3 rounded-lg px-1 py-0.5 transition-colors hover:bg-gray-50/80"
              >
                <span className="w-36 shrink-0 truncate text-right text-[11px] font-medium text-gray-500">
                  {stage.stage}
                </span>
                <div className="relative h-8 flex-1 overflow-hidden rounded-r-lg bg-gray-50">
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

        <div className="flex shrink-0 flex-col justify-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-5 lg:w-48">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
              Avg. Conversion
            </p>
            <p className="mt-1 text-3xl font-bold text-[#27AE60]">
              <AnimatedCounter value={funnelMetrics.conversion} format="percent" />
            </p>
          </div>
          <div className="h-px bg-gray-200" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
              Avg. Time to Certification
            </p>
            <p className="mt-1 text-3xl font-bold text-gray-900">
              <AnimatedCounter value={funnelMetrics.avgDays} format="number" />
              <span className="ml-1 text-lg font-semibold text-gray-500">d</span>
            </p>
          </div>
        </div>
      </div>
    </ChartShell>
  );
}
