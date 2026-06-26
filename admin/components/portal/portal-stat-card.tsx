"use client";

import { useId, useMemo } from "react";
import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";

export function sparkFromBase(base: number) {
  const n = Math.max(4, Math.min(120, base + 6));
  const pattern = [0.52, 0.58, 0.54, 0.66, 0.61, 0.72, 0.68, 0.82];
  return pattern.map((ratio, i) => ({
    i,
    v: Math.round(n * ratio),
  }));
}

function resolveStatColor(iconClassName: string, chartColor?: string): string {
  if (chartColor) return chartColor;
  if (iconClassName.includes("blue")) return "#2563EB";
  if (iconClassName.includes("red")) return "#EF4444";
  if (iconClassName.includes("amber")) return "#D97706";
  return "#15803D";
}

export type PortalStatVisual = "sparkline" | "donut" | "none";

export interface PortalStatCardProps {
  label: string;
  value: string | number;
  /** @deprecated Use trendLabel instead */
  change?: string;
  /** @deprecated Use trendPositive instead */
  changePositive?: boolean;
  icon: LucideIcon;
  iconWrapperClassName: string;
  iconClassName: string;
  visual?: PortalStatVisual;
  chartColor?: string;
  sparkBase?: number;
  percent?: number;
  trendLabel?: string;
  trendPositive?: boolean;
  monthlyCount?: number;
}

function StatDonut({ percent, color }: { percent: number; color: string }) {
  const size = 48;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative h-12 w-12 shrink-0 self-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-gray-100 dark:text-gray-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-medium text-gray-500 dark:text-gray-400">
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

function StatSparkline({ base, color }: { base: number; color: string }) {
  const gradientId = useId();
  const spark = useMemo(() => sparkFromBase(base), [base]);
  const lastIndex = spark.length - 1;

  return (
    <div className="h-8 w-[72px] shrink-0 self-center">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={spark} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.38} />
              <stop offset="72%" stopColor={color} stopOpacity={0.1} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            fill={`url(#${gradientId})`}
            fillOpacity={1}
            strokeWidth={2}
            isAnimationActive={false}
            dot={({ cx, cy, index }) => {
              if (index !== lastIndex || cx == null || cy == null) {
                return <g key={`dot-${index}`} />;
              }
              return (
                <circle
                  key={`dot-${index}`}
                  cx={cx}
                  cy={cy}
                  r={3.5}
                  fill="#ffffff"
                  stroke={color}
                  strokeWidth={2}
                />
              );
            }}
            activeDot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PortalStatCard({
  label,
  value,
  change,
  changePositive = true,
  icon: Icon,
  iconWrapperClassName,
  iconClassName,
  visual = "none",
  chartColor,
  sparkBase,
  percent,
  trendLabel,
  trendPositive,
  monthlyCount,
}: PortalStatCardProps) {
  const statColor = resolveStatColor(iconClassName, chartColor);
  const numericValue = typeof value === "number" ? value : Number.parseFloat(String(value));
  const sparkBaseValue = sparkBase ?? (Number.isFinite(numericValue) ? numericValue : 1);
  const resolvedTrendLabel = visual === "donut" ? undefined : trendLabel ?? change;
  const resolvedTrendPositive = trendPositive ?? changePositive;
  const showTrendRow = Boolean(resolvedTrendLabel) || monthlyCount !== undefined;
  const TrendIcon = resolvedTrendPositive ? TrendingUp : TrendingDown;

  return (
    <div
      className={cn(
        "rounded-[16px] bg-white px-3.5 py-3 ring-1 ring-black/[0.04]",
        "shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:bg-[#FAFAFA]",
        "dark:bg-gray-900 dark:ring-gray-800 dark:hover:bg-gray-800/80"
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center self-center rounded-[12px]",
            iconWrapperClassName
          )}
        >
          <Icon className={cn("h-5 w-5", iconClassName)} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center self-center">
          <p className={portalIos.statLabel}>{label}</p>
          <p className="mt-0.5 text-[22px] font-semibold leading-none tracking-tight text-[#1C1C1E] tabular-nums dark:text-gray-100">
            {value}
          </p>
          {showTrendRow ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px]">
              {resolvedTrendLabel ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 font-medium",
                    resolvedTrendPositive ? "text-[#15803D]" : "text-[#FF3B30]"
                  )}
                >
                  <TrendIcon className="h-3 w-3 shrink-0" />
                  {resolvedTrendLabel}
                </span>
              ) : null}
              {monthlyCount !== undefined ? (
                <span className="text-gray-500 dark:text-gray-400">
                  {monthlyCount} this month
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {visual === "sparkline" ? (
          <StatSparkline base={sparkBaseValue} color={statColor} />
        ) : null}
        {visual === "donut" && percent !== undefined ? (
          <StatDonut percent={percent} color={statColor} />
        ) : null}
      </div>
    </div>
  );
}
