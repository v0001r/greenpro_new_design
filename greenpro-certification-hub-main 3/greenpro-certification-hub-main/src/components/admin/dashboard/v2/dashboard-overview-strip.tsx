"use client";

import { motion } from "framer-motion";
import { useDashboardData } from "./dashboard-data-provider";
import { interactiveCardClass } from "./interactive-card";
import { cn } from "@/lib/utils";

export function DashboardOverviewStrip() {
  const { platformOverview } = useDashboardData();

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:items-stretch xl:grid-cols-6 [&>*]:h-full">
      {platformOverview.map((stat, i) => (
        <motion.div
          key={stat.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          whileHover={{ y: -3, scale: 1.02 }}
            className={cn(interactiveCardClass, "flex h-full min-h-[88px] cursor-default flex-col justify-center px-4 py-3")}
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{stat.label}</p>
          <p className="mt-1 text-xl font-bold text-gray-900">{stat.value}</p>
          <p className="mt-0.5 text-[11px] text-gray-500">{stat.hint}</p>
        </motion.div>
      ))}
    </div>
  );
}
