"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";

export { dashboardInteractiveCardClass as interactiveCardClass };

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
      className={cn(dashboardInteractiveCardClass, className)}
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
