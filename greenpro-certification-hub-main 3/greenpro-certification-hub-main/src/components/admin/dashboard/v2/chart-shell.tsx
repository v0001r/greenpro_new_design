"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { interactiveCardClass } from "./interactive-card";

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
  /** Stretch card to match siblings in an equal-height grid */
  fillHeight?: boolean;
}) {
  return (
    <motion.div
      className={cn(
        interactiveCardClass,
        "w-full min-w-0 p-5",
        fillHeight && "flex h-full min-h-0 flex-col",
        className
      )}
      whileHover={{ y: -4, scale: 1.002 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
    >
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-gray-900 transition-colors group-hover:text-[#27AE60]">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-[12px] text-gray-500">{subtitle}</p>}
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
