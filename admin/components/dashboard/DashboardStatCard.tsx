"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/cn";
import { dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";

export function sparkFromBase(base: number) {
  const n = Math.max(1, Math.min(120, base + 6));
  return [1, 2, 3, 4, 5, 6].map((i) => ({
    i,
    v: Math.round(n * (0.55 + 0.08 * i)),
  }));
}

export type DashboardStatCardProps = {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  sparkColor: string;
  sparkBase: number;
  trend?: number;
  positive?: boolean;
  loading?: boolean;
};

export function DashboardStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  sparkColor,
  sparkBase,
  trend = 0,
  positive = true,
  loading = false,
}: DashboardStatCardProps) {
  const spark = sparkFromBase(sparkBase);
  const showTrend = trend !== 0;
  const stroke = positive ? "#27AE60" : "#EF4444";

  return (
    <motion.div
      className={cn(
        dashboardInteractiveCardClass,
        "flex h-full min-h-[200px] flex-col p-4",
        loading && "animate-pulse"
      )}
      whileHover={{ y: -5, scale: 1.015 }}
      transition={{ type: "spring", stiffness: 400, damping: 15 }}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
          <Icon className="h-5 w-5 text-[#27AE60]" />
        </div>
        {showTrend ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
              positive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
            )}
          >
            {positive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(trend).toFixed(1)}%
          </span>
        ) : (
          <span className="text-[10px] font-medium text-gray-400">—</span>
        )}
      </div>

      <p className="mt-3 text-[12px] font-medium text-gray-500 dark:text-gray-400">{title}</p>
      <p className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100">
        {value}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-gray-400 dark:text-gray-500">{subtitle}</p>

      <div className="mt-auto pt-2">
        <div className="h-8 min-h-[32px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={32}>
            <AreaChart data={spark}>
              <Area
                type="monotone"
                dataKey="v"
                stroke={stroke}
                fill={stroke}
                fillOpacity={0.12}
                strokeWidth={1.5}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}
