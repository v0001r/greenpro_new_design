"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { fadeIn } from "@/components/products/uncertified/urn-process-blocks";

export type UrnDetailsStatItem = {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  iconClassName?: string;
  iconBgClassName?: string;
};

export function UrnDetailsStatBar({ stats }: { stats: UrnDetailsStatItem[] }) {
  if (!stats.length) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          {...fadeIn(0.05 * i)}
          className="flex items-center gap-4 rounded-xl border border-gray-200/90 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
              s.iconBgClassName ?? "bg-emerald-50 dark:bg-emerald-950/50"
            }`}
          >
            <s.icon className={`h-5 w-5 ${s.iconClassName ?? "text-[#15803d]"}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{s.label}</p>
            <p className="mt-1 text-2xl font-bold leading-none tracking-tight text-gray-900 dark:text-gray-100">
              {s.value}
            </p>
            {s.sub ? (
              <p className="mt-1.5 truncate text-xs text-gray-500 dark:text-gray-400">{s.sub}</p>
            ) : null}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
