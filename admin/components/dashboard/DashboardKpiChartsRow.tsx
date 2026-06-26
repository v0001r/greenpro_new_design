"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Calendar } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/dashboard/hub/ChartFrame";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import { RevenueOverviewCard } from "@/components/dashboard/RevenueOverviewCard";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import type { DashboardOverview } from "@/lib/adminDashboardOverviewApi";
import {
  fetchAdminDashboardRevenue,
  parseAdminDashboardRevenueResponse,
  REVENUE_PERIOD_OPTIONS,
  type RevenuePeriodValue,
} from "@/lib/adminDashboardRevenueApi";
import type { DashboardProductScopeFilters } from "@/lib/dashboardFilterState";
import { formatApiError } from "@/lib/formatApiError";
import {
  chartHoverProps,
  dashboardChartAxisTick,
  dashboardChartGrid,
  dashboardChartTooltipStyle,
  dashboardEqualHeightGrid3Class,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const MINI_H = 220;
const DEFAULT_REVENUE_PERIOD: RevenuePeriodValue = "last_month";

function RevenuePeriodSelect({
  value,
  onChange,
  disabled,
}: {
  value: RevenuePeriodValue;
  onChange: (v: RevenuePeriodValue) => void;
  disabled?: boolean;
}) {
  const options = useMemo(
    () => REVENUE_PERIOD_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    []
  );

  return (
    <div className="flex items-center gap-1.5">
      <Calendar className="hidden h-3.5 w-3.5 text-gray-400 sm:block" aria-hidden />
      <SingleSelectDropdown
        label="Period"
        labelClassName="sr-only"
        value={value}
        onChange={(v) => onChange(v as RevenuePeriodValue)}
        options={options}
        searchable={false}
        listScroll="short"
        variant="filter"
        className="min-w-[130px] sm:min-w-[150px]"
        disabled={disabled}
      />
    </div>
  );
}

export function DashboardKpiChartsRow({
  charts,
  loading,
  scopeFilters,
  canViewRevenue,
}: {
  charts: DashboardOverview["charts"] | null;
  loading?: boolean;
  scopeFilters?: DashboardProductScopeFilters;
  canViewRevenue?: boolean;
}) {
  const [period, setPeriod] = useState<RevenuePeriodValue>(DEFAULT_REVENUE_PERIOD);
  const [revenueLoading, setRevenueLoading] = useState(!!canViewRevenue);

  const emptyRevenue = useMemo(() => parseAdminDashboardRevenueResponse({}), []);
  const [weeklyComparison, setWeeklyComparison] = useState(
    emptyRevenue.weeklyComparison
  );

  const loadRevenue = useCallback(async () => {
    if (!canViewRevenue) return;
    setRevenueLoading(true);
    try {
      const result = await fetchAdminDashboardRevenue(period, scopeFilters);
      setWeeklyComparison(result.weeklyComparison);
    } catch (err) {
      if (!isAxiosError(err)) {
        console.error(err);
      } else if (err.response?.status !== 401 && err.response?.status !== 403) {
        console.error(formatApiError(err));
      }
      setWeeklyComparison(emptyRevenue.weeklyComparison);
    } finally {
      setRevenueLoading(false);
    }
  }, [canViewRevenue, period, scopeFilters, emptyRevenue.weeklyComparison]);

  useEffect(() => {
    void loadRevenue();
  }, [loadRevenue]);

  const pipelineTrend = useMemo(
    () =>
      (charts?.trends.monthlyCertified ?? []).map((r) => ({
        month: r.month,
        certified: r.certified,
        uncertified: r.uncertified,
      })),
    [charts?.trends.monthlyCertified]
  );

  const topCategories = useMemo(
    () =>
      [...(charts?.products.categoryCertified ?? [])]
        .sort((a, b) => b.certifiedProducts - a.certifiedProducts)
        .slice(0, 5),
    [charts?.products.categoryCertified]
  );

  const emptyMsg = loading ? "Loading…" : "No data for the selected filters.";
  const periodSelect = (
    <RevenuePeriodSelect value={period} onChange={setPeriod} disabled={revenueLoading} />
  );

  return (
    <div
      className={cn(
        dashboardEqualHeightGrid3Class,
        !canViewRevenue && "xl:grid-cols-2"
      )}
    >
      <ChartShell fillHeight title="Certification pipeline" subtitle="Certified vs uncertified (monthly)">
        <ChartFrame height={MINI_H}>
          {loading ? (
            <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
          ) : pipelineTrend.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-gray-500">{emptyMsg}</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pipelineTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={dashboardChartAxisTick} axisLine={false} tickLine={false} />
                <YAxis tick={dashboardChartAxisTick} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={dashboardChartTooltipStyle} cursor={chartHoverProps.cursor} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" iconSize={7} />
                <Line
                  type="monotone"
                  dataKey="certified"
                  stroke="#27AE60"
                  strokeWidth={3}
                  dot={false}
                  name="Certified"
                  activeDot={chartHoverProps.activeDot}
                />
                <Line
                  type="monotone"
                  dataKey="uncertified"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={false}
                  name="Uncertified"
                  activeDot={chartHoverProps.activeDot}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartFrame>
      </ChartShell>

      <ChartShell fillHeight title="Top categories" subtitle="Certified products by category">
        <ChartFrame height={MINI_H}>
          {loading ? (
            <div className="h-full animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
          ) : topCategories.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-gray-500">{emptyMsg}</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCategories} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={dashboardChartGrid} strokeDasharray="4 4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={dashboardChartAxisTick}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={dashboardChartAxisTick} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={dashboardChartTooltipStyle} cursor={chartHoverProps.cursor} />
                <Bar
                  dataKey="certifiedProducts"
                  fill="#3498DB"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  name="Certified"
                  activeBar={chartHoverProps.barActiveStyle}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartFrame>
      </ChartShell>

      {canViewRevenue ? (
        <RevenueOverviewCard
          weeklyComparison={weeklyComparison}
          loading={revenueLoading}
          periodSelect={periodSelect}
          chartHeight={MINI_H}
          gradientId="kpiRevenueOverviewGrad"
          className="min-w-0"
        />
      ) : null}
    </div>
  );
}
