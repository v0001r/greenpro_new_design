"use client";

import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { PaymentStatusCard } from "./payment-status-card";
import { useDashboardData } from "./dashboard-data-provider";
import { equalHeightGridClass } from "./dashboard-layout";
import { formatInr } from "@/lib/domain-data";

export function DashboardPaymentInsights() {
  const { paymentTypeBreakdown } = useDashboardData();

  return (
    <div className={equalHeightGridClass}>
      <PaymentStatusCard />

      <ChartShell fillHeight title="Revenue by Type" subtitle="Registration, certification, and renewal">
        <div className="flex h-full min-h-[420px] flex-col justify-center space-y-3">
          {paymentTypeBreakdown.map((slice, i) => {
            const total = paymentTypeBreakdown.reduce((s, x) => s + x.value, 0) || 1;
            const pct = Math.round((slice.value / total) * 100);
            return (
              <motion.div
                key={slice.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ x: 4, scale: 1.01 }}
                className="group rounded-2xl border border-white/80 bg-white/60 px-4 py-3 backdrop-blur-sm transition-shadow duration-300 hover:border-gray-200 hover:shadow-md"
              >
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-700">{slice.name}</span>
                  <span className="font-bold text-gray-900">{formatInr(slice.value)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100/80">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: slice.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: i * 0.1 }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-gray-400">{pct}% of total revenue</p>
              </motion.div>
            );
          })}
        </div>
      </ChartShell>
    </div>
  );
}
