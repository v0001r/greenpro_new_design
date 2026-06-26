"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from "recharts";
import { AnimatedCounter } from "./animated-counter";
import { useDashboardData } from "./dashboard-data-provider";
import { cn } from "@/lib/utils";

const STATUS_META = {
  Paid: {
    color: "#27AE60",
    glow: "rgba(39,174,96,0.35)",
    icon: CheckCircle2,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    bar: "bg-emerald-500",
  },
  Pending: {
    color: "#F59E0B",
    glow: "rgba(245,158,11,0.35)",
    icon: Clock,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    bar: "bg-amber-500",
  },
  Overdue: {
    color: "#EF4444",
    glow: "rgba(239,68,68,0.35)",
    icon: AlertTriangle,
    iconBg: "bg-red-50",
    iconColor: "text-red-500",
    bar: "bg-red-500",
  },
} as const;

type StatusName = keyof typeof STATUS_META;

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
    <div className="rounded-xl border border-white/60 bg-white/95 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.1)] backdrop-blur-md">
      <p className="text-[11px] font-medium text-gray-500">{item.name}</p>
      <p className="text-sm font-bold text-gray-900">{item.value} payments</p>
    </div>
  );
}

function ActiveDonutShape(props: {
  cx?: number;
  cy?: number;
  innerRadius?: number;
  outerRadius?: number;
  startAngle?: number;
  endAngle?: number;
  fill?: string;
}) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={(outerRadius ?? 0) + 8}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
      stroke="#fff"
      strokeWidth={3}
    />
  );
}

export function PaymentStatusCard() {
  const { paymentStatusBreakdown } = useDashboardData();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const data = useMemo(
    () =>
      paymentStatusBreakdown.map((slice) => ({
        ...slice,
        meta: STATUS_META[slice.name as StatusName],
      })),
    [paymentStatusBreakdown]
  );

  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  const active = activeIndex !== undefined ? data[activeIndex] : null;
  const centerValue = active?.value ?? total;
  const centerLabel = active?.name ?? "Total";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "flex h-full min-h-0 w-full min-w-0 flex-col rounded-2xl border border-white/70 p-5 sm:p-6",
        "bg-gradient-to-br from-white/95 via-white/90 to-gray-50/80",
        "shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_32px_rgba(0,0,0,0.04)]",
        "backdrop-blur-xl transition-shadow duration-300",
        "hover:shadow-[0_4px_24px_rgba(0,0,0,0.06)]"
      )}
    >
      {/* Header */}
      <div className="mb-5 shrink-0 border-b border-gray-100/80 pb-4">
        <h3 className="text-[17px] font-semibold tracking-tight text-gray-900">Payment Status</h3>
        <p className="mt-1 text-[13px] text-gray-500">Paid, pending, and overdue breakdown</p>
      </div>

      {/* Split body: stats left · chart right */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 lg:flex-row lg:items-center lg:gap-4">
        {/* Left — vertical status list */}
        <div className="flex w-full flex-col gap-3 lg:w-[46%] lg:shrink-0">
          {data.map((item, i) => {
            const meta = item.meta ?? STATUS_META.Paid;
            const Icon = meta.icon;
            const isActive = activeIndex === i;
            const pct = Math.round((item.value / total) * 100);

            return (
              <motion.button
                key={item.name}
                type="button"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.06 + i * 0.07 }}
                whileHover={{ x: 4, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseLeave={() => setActiveIndex(undefined)}
                onFocus={() => setActiveIndex(i)}
                onBlur={() => setActiveIndex(undefined)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border border-white/80 p-3 text-left outline-none sm:p-4",
                  "bg-white/75 shadow-[0_2px_10px_rgba(0,0,0,0.03)] backdrop-blur-sm",
                  "transition-all duration-300",
                  isActive && "border-transparent"
                )}
                style={
                  isActive
                    ? { boxShadow: `0 0 0 2px ${item.color}33, 0 8px 24px ${meta.glow}` }
                    : undefined
                }
              >
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300",
                    meta.iconBg,
                    isActive && "scale-105"
                  )}
                >
                  <Icon className={cn("h-5 w-5", meta.iconColor)} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-semibold text-gray-700">{item.name}</p>
                    <p className="text-2xl font-bold leading-none" style={{ color: item.color }}>
                      <AnimatedCounter value={item.value} format="number" />
                    </p>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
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

        {/* Right — donut chart */}
        <div className="relative flex min-h-[240px] w-full flex-1 items-center justify-center lg:min-h-0">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-gray-50/50 to-transparent" />
          <div className="relative h-[240px] w-full max-w-[280px] lg:h-[260px] lg:max-w-none">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius="52%"
                  outerRadius="78%"
                  dataKey="value"
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  isAnimationActive
                  animationDuration={1000}
                  animationBegin={200}
                  activeIndex={activeIndex}
                  activeShape={ActiveDonutShape}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(undefined)}
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      opacity={activeIndex === undefined || activeIndex === index ? 1 : 0.4}
                      className="transition-opacity duration-300"
                    />
                  ))}
                </Pie>
                <Tooltip content={<PaymentTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <motion.p
                key={centerLabel}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="text-4xl font-bold text-gray-900"
              >
                <AnimatedCounter value={centerValue} format="number" />
              </motion.p>
              <motion.p
                key={`${centerLabel}-lbl`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-1 text-[11px] font-semibold uppercase tracking-widest text-gray-400"
              >
                {centerLabel}
              </motion.p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
