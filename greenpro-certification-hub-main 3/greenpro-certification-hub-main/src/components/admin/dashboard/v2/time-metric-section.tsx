"use client";

import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { AnimatedCounter } from "./animated-counter";
import { useDashboardData } from "./dashboard-data-provider";

const stagePills = [
  { label: "Technical", days: 12 },
  { label: "Audit", days: 15 },
  { label: "Review", days: 22 },
];

export function TimeMetricSection() {
  const { funnelMetrics } = useDashboardData();

  return (
    <ChartShell fillHeight title="Avg. Time to Certification" subtitle="End-to-end processing duration">
      <div className="flex flex-col items-center justify-center py-6">
        <p className="text-6xl font-bold tracking-tight text-gray-900">
          <AnimatedCounter value={funnelMetrics.avgDays} format="number" />
          <span className="ml-1 text-3xl font-semibold text-gray-400">d</span>
        </p>
        <p className="mt-2 text-sm text-gray-500">Average across all certified products</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {stagePills.map((pill) => (
            <motion.div
              key={pill.label}
              whileHover={{ scale: 1.06, y: -2 }}
              className="cursor-default rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-center transition-shadow hover:border-[#27AE60]/30 hover:shadow-md"
            >
              <p className="text-[11px] font-medium text-gray-500">{pill.label}</p>
              <p className="text-sm font-bold text-gray-900">{pill.days}d</p>
            </motion.div>
          ))}
        </div>
      </div>
    </ChartShell>
  );
}
