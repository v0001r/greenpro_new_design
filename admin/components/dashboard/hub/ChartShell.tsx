"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";

export function ChartShell({
  title,
  subtitle,
  children,
  className,
  headerRight,
  fillHeight = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  headerRight?: React.ReactNode;
  fillHeight?: boolean;
}) {
  return (
    <motion.div
      className={cn(
        dashboardInteractiveCardClass,
        "group w-full min-w-0 p-5",
        fillHeight && "flex h-full min-h-0 flex-col",
        className
      )}
      whileHover={{ y: -4, scale: 1.002 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
    >
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-gray-900 transition-colors group-hover:text-[#27AE60] dark:text-gray-100">
            {title}
          </h3>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] text-gray-500 dark:text-gray-400">{subtitle}</p>
          ) : null}
        </div>
        {headerRight}
      </div>
      <div
        className={cn(
          "transition-opacity duration-300 hover:opacity-[0.98]",
          fillHeight && "flex min-h-0 flex-1 flex-col"
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}
