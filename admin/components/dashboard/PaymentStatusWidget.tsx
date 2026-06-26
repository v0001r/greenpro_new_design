"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { DashboardPaymentStatus } from "@/lib/adminDashboardOverviewApi";
import { dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const STATUS_META = {
  paid: {
    color: "#27AE60",
    glow: "rgba(39,174,96,0.35)",
    icon: CheckCircle2,
    iconBg: "bg-emerald-50 dark:bg-emerald-950/40",
    iconColor: "text-emerald-600",
    bar: "bg-emerald-500",
    label: "Paid" as const,
  },
  pending: {
    color: "#F59E0B",
    glow: "rgba(245,158,11,0.35)",
    icon: Clock,
    iconBg: "bg-amber-50 dark:bg-amber-950/40",
    iconColor: "text-amber-600",
    bar: "bg-amber-500",
    label: "Pending" as const,
  },
};

function PaymentTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name: string; value: number }[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-md dark:border-gray-700 dark:bg-gray-900">
      <p className="text-[11px] font-medium text-gray-500">{item.name}</p>
      <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{item.value} payments</p>
    </div>
  );
}

function PaymentStatusSkeleton() {
  return (
    <div className={cn(dashboardInteractiveCardClass, "min-h-[360px] animate-pulse p-6")} />
  );
}

export function PaymentStatusWidget({
  data,
  loading,
}: {
  data: DashboardPaymentStatus | null;
  loading?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const chartData = useMemo(() => {
    const source = data?.chart?.length ? data.chart : data?.items ?? [];
    return source
      .filter((item) => item.key === "paid" || item.key === "pending")
      .slice(0, 2)
      .map((item) => ({
        ...item,
        name: item.label,
        value: item.count,
        color: STATUS_META[item.key].color,
        meta: STATUS_META[item.key],
      }));
  }, [data]);

  if (loading) return <PaymentStatusSkeleton />;
  if (!data) return null;

  const total = data.total || chartData.reduce((sum, d) => sum + d.value, 0) || 0;
  const active = activeIndex !== undefined ? chartData[activeIndex] : null;
  const centerValue = active?.value ?? total;
  const centerLabel = active?.label ?? "Total";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        dashboardInteractiveCardClass,
        "flex h-full min-h-0 w-full min-w-0 flex-col p-5 sm:p-6"
      )}
    >
      <div className="mb-5 shrink-0 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-[17px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">
          Payment Status
        </h3>
        <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">Paid and pending breakdown</p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 lg:flex-row lg:items-center lg:gap-4">
        <div className="flex w-full flex-col gap-3 lg:w-[46%] lg:shrink-0">
          {chartData.map((item, i) => {
            const meta = item.meta;
            const Icon = meta.icon;
            const isActive = activeIndex === i;
            const pct = item.percent > 0 ? Math.round(item.percent) : total > 0 ? Math.round((item.value / total) * 100) : 0;

            return (
              <motion.button
                key={item.key}
                type="button"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.06 + i * 0.07 }}
                whileHover={{ x: 4, scale: 1.01 }}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseLeave={() => setActiveIndex(undefined)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left outline-none sm:p-4 dark:border-gray-800",
                  "bg-white shadow-sm transition-all duration-300 dark:bg-gray-950/40",
                  isActive && "border-transparent"
                )}
                style={
                  isActive
                    ? { boxShadow: `0 0 0 2px ${item.color}33, 0 8px 24px ${meta.glow}` }
                    : undefined
                }
              >
                <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", meta.iconBg)}>
                  <Icon className={cn("h-5 w-5", meta.iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-semibold text-gray-700 dark:text-gray-300">{item.label}</p>
                    <p className="text-2xl font-bold leading-none" style={{ color: item.color }}>
                      {item.value}
                    </p>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <motion.div
                      className={cn("h-full rounded-full", meta.bar)}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, delay: 0.2 + i * 0.08 }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] font-medium text-gray-400">{pct}% of total</p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="relative flex min-h-[240px] w-full flex-1 items-center justify-center lg:min-h-0">
          <div className="relative h-[240px] w-full max-w-[280px] lg:h-[260px] lg:max-w-none">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius="52%"
                    outerRadius="78%"
                    dataKey="value"
                    paddingAngle={2}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(undefined)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={entry.key}
                        fill={entry.color}
                        opacity={activeIndex === undefined || activeIndex === index ? 1 : 0.4}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<PaymentTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">No payment data</div>
            )}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-4xl font-bold text-gray-900 dark:text-gray-100">{centerValue}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                {centerLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
