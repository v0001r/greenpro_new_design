"use client";

import { Link } from "@/components/Link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { AnimatedCounter } from "./animated-counter";
import { KpiSparkline } from "./kpi-sparkline";
import { useDashboardData } from "./dashboard-data-provider";
import { interactiveCardClass } from "./interactive-card";
import { cn } from "@/lib/utils";

function sparkColor(change: number, fallback: string) {
  if (change < 0) return "#EF4444";
  return fallback;
}

export function DashboardKpiGrid() {
  const { kpiCards } = useDashboardData();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch xl:grid-cols-4 [&>*]:h-full">
      {kpiCards.map((kpi, i) => {
        const positive = kpi.change >= 0;
        const stroke = sparkColor(kpi.change, "#27AE60");

        const inner = (
          <>
            <div className="flex items-start justify-between">
              <motion.div
                className={cn("flex h-10 w-10 items-center justify-center rounded-xl", kpi.iconBg)}
                whileHover={{ scale: 1.1, rotate: 3 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
              >
                <kpi.icon className={cn("h-5 w-5", kpi.iconColor)} />
              </motion.div>
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  positive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                )}
              >
                {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(kpi.change)}%
              </span>
            </div>

            <p className="mt-3 text-[12px] font-medium text-gray-500">{kpi.label}</p>
            <p className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-gray-900">
              <AnimatedCounter value={kpi.value} format={kpi.format} />
            </p>
            <p className="mt-1 text-[11px] leading-snug text-gray-400">{kpi.detail}</p>

            <div className="mt-auto flex items-end justify-between gap-2 pt-2">
              <div className="min-w-0 flex-1">
                <KpiSparkline values={kpi.sparkline} color={stroke} delay={0.15 + i * 0.05} />
              </div>
              {kpi.href && (
                <ChevronRight className="mb-2 h-4 w-4 shrink-0 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#27AE60]" />
              )}
            </div>
          </>
        );

        return (
          <motion.div
            key={kpi.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06, ease: [0.4, 0, 0.2, 1] }}
            whileHover={{ y: -5, scale: 1.015 }}
            className={cn(interactiveCardClass, "group flex h-full min-h-[200px] flex-col p-4")}
          >
            {kpi.href ? (
              <Link href={kpi.href} className="flex flex-1 flex-col outline-none">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
