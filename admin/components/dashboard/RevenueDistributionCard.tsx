"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { RevenueDistributionWidget, RevenuePaymentTypeKey } from "@/lib/adminDashboardRevenueApi";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import { dashboardChartTooltipStyle } from "@/lib/adminDashboardUi";
import {
  formatRevenueInr,
  formatRevenueListAmount,
} from "@/lib/adminDashboardRevenueApi";
import { REVENUE_TYPE_COLORS } from "@/lib/revenueAnalyticsColors";
import { cn } from "@/lib/cn";

const SEGMENT_COLORS: Record<RevenuePaymentTypeKey, string> = {
  registration: REVENUE_TYPE_COLORS.registration,
  certification: REVENUE_TYPE_COLORS.certification,
  renew: REVENUE_TYPE_COLORS.renewal,
};

type RevenuePieDatum = {
  name: string;
  value: number;
  amount: number;
  count: number;
  key: RevenuePaymentTypeKey;
  percentage: number;
};

/** Place tooltip outside the donut ring (radially outward from chart centre). */
function revenuePieTooltipPosition(
  point: { x?: number; y?: number },
  _payload: unknown,
  _index: number,
  _item: unknown,
  viewBox?: { x?: number; y?: number; width?: number; height?: number; cx?: number; cy?: number }
): { x: number; y: number } {
  const x = point.x ?? 0;
  const y = point.y ?? 0;
  const cx =
    viewBox?.cx ??
    (viewBox?.x != null && viewBox?.width != null ? viewBox.x + viewBox.width / 2 : x);
  const cy =
    viewBox?.cy ??
    (viewBox?.y != null && viewBox?.height != null ? viewBox.y + viewBox.height / 2 : y);

  let dx = x - cx;
  let dy = y - cy;
  const len = Math.hypot(dx, dy);
  if (len < 8) {
    dx = 0;
    dy = -1;
  } else {
    dx /= len;
    dy /= len;
  }

  const outward = 52;
  return {
    x: cx + dx * (len + outward),
    y: cy + dy * (len + outward),
  };
}

function RevenuePieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: RevenuePieDatum }>;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div
      className="rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-md dark:border-gray-700 dark:bg-gray-900"
      style={dashboardChartTooltipStyle}
    >
      <p className="text-xs font-semibold text-gray-900 dark:text-gray-100">{item.name}</p>
      <p className="mt-1 text-xs tabular-nums text-gray-800 dark:text-gray-200">
        {formatRevenueListAmount(item.amount)}{" "}
        <span className="text-gray-500 dark:text-gray-400">({item.percentage.toFixed(1)}%)</span>
      </p>
      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
        {item.count.toLocaleString("en-IN")} payments
      </p>
    </div>
  );
}

type Props = {
  distribution: RevenueDistributionWidget;
  loading?: boolean;
  periodSelect: React.ReactNode;
  className?: string;
};

function DistributionSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_1fr]">
      <div className="mx-auto h-[220px] w-[220px] animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
        ))}
      </div>
    </div>
  );
}

export function RevenueDistributionCard({
  distribution,
  loading,
  periodSelect,
  className,
}: Props) {
  const isEmpty = !loading && distribution.totalRevenue === 0;

  const pieData = useMemo((): RevenuePieDatum[] => {
    return distribution.segments
      .filter((s) => (s.percentage ?? 0) > 0 || s.amount > 0)
      .map((s) => ({
        name: s.label,
        value: s.amount > 0 ? s.amount : 0.001,
        amount: s.amount,
        count: s.count,
        key: s.key,
        percentage: s.percentage ?? 0,
      }));
  }, [distribution.segments]);

  const showPie = pieData.length > 0 && !isEmpty;

  const headerRight = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
        {loading ? "—" : `${distribution.totalCount.toLocaleString("en-IN")} Total`}
      </span>
      {periodSelect}
    </div>
  );

  return (
    <ChartShell
      title="Revenue distribution"
      subtitle="Share of revenue by payment type in the selected period."
      headerRight={headerRight}
      className={cn(className)}
      fillHeight
    >
        {loading ? (
          <DistributionSkeleton />
        ) : isEmpty ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-32 w-32 items-center justify-center rounded-full border-2 border-dashed border-gray-200 dark:border-gray-700">
              <span className="text-xs text-gray-400">No revenue</span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">No revenue in this period</p>
          </div>
        ) : (
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,300px)_1fr]">
            <div className="relative mx-auto h-[240px] w-full max-w-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                {showPie ? (
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="88%"
                      paddingAngle={2}
                      dataKey="value"
                      nameKey="name"
                      stroke="none"
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.key} fill={SEGMENT_COLORS[entry.key]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={<RevenuePieTooltip />}
                      allowEscapeViewBox={{ x: true, y: true }}
                      wrapperStyle={{ zIndex: 30, outline: "none" }}
                      cursor={false}
                      isAnimationActive={false}
                    />
                  </PieChart>
                ) : (
                  <PieChart>
                    <Pie
                      data={[{ name: "empty", value: 1 }]}
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="88%"
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill="hsl(220, 13%, 91%)" />
                    </Pie>
                  </PieChart>
                )}
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {distribution.centerLabel}
                </p>
                <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatRevenueInr(distribution.totalRevenue)}
                </p>
              </div>
            </div>

            <ul className="space-y-5">
              {distribution.segments.map((segment) => {
                const pct = segment.percentage ?? 0;
                const color = SEGMENT_COLORS[segment.key];
                return (
                  <li key={segment.key}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: color }}
                          aria-hidden
                        />
                        <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                          {segment.label}
                        </span>
                        <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                          {segment.count.toLocaleString("en-IN")} Payments
                        </span>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                        {formatRevenueListAmount(segment.amount)}{" "}
                        <span className="font-normal text-gray-500 dark:text-gray-400">
                          ({pct.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, pct))}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
    </ChartShell>
  );
}
