"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const interactiveCardClass = cn(
  "rounded-2xl border border-gray-100 bg-white",
  "shadow-[0_1px_3px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.03)]",
  "transition-colors duration-300",
  "hover:border-[#27AE60]/25 hover:shadow-[0_12px_40px_rgba(39,174,96,0.1)]"
);

export function InteractiveCard({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={cn(interactiveCardClass, className)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -4, scale: 1.005 }}
      whileTap={{ scale: 0.998 }}
    >
      {children}
    </motion.div>
  );
}

export const chartHoverProps = {
  cursor: { stroke: "rgba(39,174,96,0.35)", strokeWidth: 1, strokeDasharray: "4 4" },
  activeDot: { r: 6, strokeWidth: 2, fill: "#fff", stroke: "#27AE60" },
  barActiveStyle: { fill: "#1e8f4e", opacity: 0.95 },
};
