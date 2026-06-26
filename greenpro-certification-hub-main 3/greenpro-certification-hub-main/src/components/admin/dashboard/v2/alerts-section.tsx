"use client";

import { Link } from "@/components/Link";
import { ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { useDashboardData } from "./dashboard-data-provider";
import { cn } from "@/lib/utils";

export function AlertsSection() {
  const { alerts } = useDashboardData();

  return (
    <ChartShell fillHeight title="Alerts & Actions" subtitle="Items requiring your attention">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {alerts.map((alert, i) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: i * 0.08 }}
          >
            <Link
              href={alert.href}
              className={cn(
                "group flex items-center justify-between rounded-xl border p-4 transition-all duration-300",
                "hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/5",
                alert.color
              )}
            >
              <div className="flex items-center gap-3">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", alert.dot)} />
                <span className="text-sm font-medium text-gray-800">{alert.title}</span>
              </div>
              <span className="flex items-center gap-0.5 text-[12px] font-semibold text-[#27AE60] opacity-0 transition-opacity group-hover:opacity-100">
                View All
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </ChartShell>
  );
}
