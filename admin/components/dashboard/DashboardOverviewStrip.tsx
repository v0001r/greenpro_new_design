"use client";

import { motion } from "framer-motion";
import type { HubOverviewStat } from "@/lib/adminDashboardHubMappers";
import { dashboardInteractiveCardClass, dashboardOverviewGridClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

export function DashboardOverviewStrip({
  stats,
  loading,
}: {
  stats: HubOverviewStat[];
  loading?: boolean;
}) {
  return (
    <div className={dashboardOverviewGridClass}>
      {stats.map((stat, i) => (
        <motion.div
          key={stat.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          whileHover={{ y: -3, scale: 1.02 }}
          className={cn(
            dashboardInteractiveCardClass,
            "flex h-full min-h-[88px] cursor-default flex-col justify-center px-4 py-3",
            loading && "animate-pulse"
          )}
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{stat.label}</p>
          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</p>
          <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{stat.hint}</p>
        </motion.div>
      ))}
    </div>
  );
}
