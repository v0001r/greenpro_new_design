"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { RejectionTrendCard } from "@/components/dashboard/RejectionTrendCard";
import { VerifiedManufacturersDonutCard } from "@/components/dashboard/VerifiedManufacturersDonutCard";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import type { AdminDashboardFilters } from "@/lib/adminDashboardFilters";
import {
  fetchRejectedProductsAnalytics,
  fetchVerifiedVsUnverifiedManufacturers,
  type DashboardAnalyticsWidgetData,
} from "@/lib/dashboardAnalyticsApi";
import type { DashboardProductScopeFilters } from "@/lib/dashboardFilterState";
import {
  dashboardChartTooltipStyle,
  dashboardEqualHeightGridClass,
} from "@/lib/adminDashboardUi";
import {
  EMPTY_REJECTION_TREND,
  fetchRejectionTrend,
  isRejectionTrendEmpty,
  type RejectionTrendWidget,
} from "@/lib/rejectionTrendApi";
import { cn } from "@/lib/cn";

function ChartEmpty({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-[220px] items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/80 px-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400",
        className
      )}
    >
      {message}
    </div>
  );
}

const tooltipStyle = dashboardChartTooltipStyle;
const REJECTION_CHART_H = 260;
const REJECTION_REASON_COLORS = ["#E74C3C", "#E67E22", "#F39C12", "#95A5A6", "#BDC3C7"];

function RejectionReasonLegend({
  items,
}: {
  items: { name: string; color: string; value: string }[];
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.name} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="text-[12px] text-gray-500 dark:text-gray-400">
            {item.name}
            <span className="ml-1 font-medium text-gray-900 dark:text-gray-100">{item.value}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function AdminDashboardAnalytics({
  scopeFilters,
  apiFilters,
  rejectionTrendFromOverview,
  loading,
  showVerifiedManufacturers = true,
}: {
  scopeFilters?: DashboardProductScopeFilters;
  apiFilters?: AdminDashboardFilters;
  rejectionTrendFromOverview?: RejectionTrendWidget | null;
  loading: boolean;
  showVerifiedManufacturers?: boolean;
}) {
  const [verifiedManufacturers, setVerifiedManufacturers] =
    useState<Awaited<ReturnType<typeof fetchVerifiedVsUnverifiedManufacturers>> | null>(null);
  const [rejectionReasonsData, setRejectionReasonsData] =
    useState<DashboardAnalyticsWidgetData | null>(null);
  const [rejectionTrend, setRejectionTrend] = useState<RejectionTrendWidget>(
    rejectionTrendFromOverview ?? EMPTY_REJECTION_TREND
  );
  const [widgetsLoading, setWidgetsLoading] = useState(true);

  const trendFilters = apiFilters ?? scopeFilters ?? {};

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setWidgetsLoading(true);
      try {
        const [verified, reasons, trend] = await Promise.allSettled([
          showVerifiedManufacturers
            ? fetchVerifiedVsUnverifiedManufacturers(scopeFilters ?? {})
            : Promise.resolve(null),
          fetchRejectedProductsAnalytics(scopeFilters ?? {}),
          fetchRejectionTrend(trendFilters),
        ]);

        if (cancelled) return;

        setVerifiedManufacturers(verified.status === "fulfilled" ? verified.value : null);
        setRejectionReasonsData(reasons.status === "fulfilled" ? reasons.value : null);

        if (trend.status === "fulfilled") {
          const fetched = trend.value;
          if (!isRejectionTrendEmpty(fetched)) {
            setRejectionTrend(fetched);
          } else if (
            rejectionTrendFromOverview &&
            !isRejectionTrendEmpty(rejectionTrendFromOverview)
          ) {
            setRejectionTrend(rejectionTrendFromOverview);
          } else {
            setRejectionTrend(fetched);
          }
        } else if (
          rejectionTrendFromOverview &&
          !isRejectionTrendEmpty(rejectionTrendFromOverview)
        ) {
          setRejectionTrend(rejectionTrendFromOverview);
        }
      } finally {
        if (!cancelled) setWidgetsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [scopeFilters, apiFilters, showVerifiedManufacturers, rejectionTrendFromOverview]);

  const rejectionReasons = useMemo(() => {
    const chart = rejectionReasonsData?.chart ?? [];
    const total = chart.reduce((sum, row) => sum + row.count, 0) || 1;
    return chart.map((row, i) => ({
      name: row.label,
      value: Math.round((row.count / total) * 100),
      count: row.count,
      color: REJECTION_REASON_COLORS[i % REJECTION_REASON_COLORS.length],
    }));
  }, [rejectionReasonsData?.chart]);

  const widgetsBusy = loading || widgetsLoading;

  return (
    <motion.div className="space-y-5">
      {showVerifiedManufacturers ? (
        <div className={dashboardEqualHeightGridClass}>
          <VerifiedManufacturersDonutCard
            data={verifiedManufacturers}
            loading={widgetsBusy}
            className="min-w-0"
          />
        </div>
      ) : null}

      <div className={dashboardEqualHeightGridClass}>
        <RejectionTrendCard data={rejectionTrend} loading={widgetsBusy} />

        <ChartShell title="Rejection Reasons" subtitle="Breakdown by cause" fillHeight>
          {widgetsBusy ? (
            <ChartEmpty message="Loading…" className="h-full min-h-0 flex-1" />
          ) : rejectionReasons.length === 0 ? (
            <ChartEmpty message="No rejection reason data." className="h-full min-h-0 flex-1" />
          ) : (
            <>
              <ChartFrame height={REJECTION_CHART_H}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={rejectionReasons}
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={100}
                      dataKey="value"
                      nameKey="name"
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {rejectionReasons.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, _name, item) => [
                        `${Number(value ?? 0)}% (${item.payload.count})`,
                        "Share",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </ChartFrame>
              <RejectionReasonLegend
                items={rejectionReasons.map((r) => ({
                  name: r.name,
                  color: r.color,
                  value: `${r.value}%`,
                }))}
              />
            </>
          )}
        </ChartShell>
      </div>
    </motion.div>
  );
}
