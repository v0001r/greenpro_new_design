"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Calendar, RefreshCw } from "lucide-react";
import { RevenueGrowthCard } from "@/components/dashboard/RevenueGrowthCard";
import { RevenueTrendCard } from "@/components/dashboard/RevenueTrendCard";
import { VerifiedManufacturersDonutCard } from "@/components/dashboard/VerifiedManufacturersDonutCard";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import {
  fetchAdminDashboardRevenue,
  REVENUE_PERIOD_OPTIONS,
  type AdminDashboardRevenueAnalytics,
  type RevenuePeriodValue,
} from "@/lib/adminDashboardRevenueApi";
import {
  fetchVerifiedVsUnverifiedManufacturers,
  type DashboardAnalyticsWidgetData,
} from "@/lib/dashboardAnalyticsApi";
import type { DashboardProductScopeFilters } from "@/lib/dashboardFilterState";
import { formatInrCurrency } from "@/lib/formatInrCurrency";
import { formatApiError } from "@/lib/formatApiError";
import { dashboardEqualHeightGridClass, dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const DEFAULT_PERIOD: RevenuePeriodValue = "last_month";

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

function RevenueKpiCard({
  title,
  amount,
  count,
  accentClass,
  loading,
}: {
  title: string;
  amount: number;
  count: number;
  accentClass: string;
  loading: boolean;
}) {
  return (
    <div className={cn(dashboardInteractiveCardClass, "flex min-h-[120px] flex-col justify-center p-4")}>
      <p className="text-[12px] font-medium text-gray-500 dark:text-gray-400">{title}</p>
      <p className="mt-2 text-[22px] font-bold tracking-tight text-gray-900 dark:text-gray-100 sm:text-2xl">
        {loading ? "—" : formatInrCurrency(amount)}
      </p>
      <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
        {loading ? "…" : `${count.toLocaleString("en-IN")} payments`}
      </p>
      <div className={cn("mt-3 h-1 w-full rounded-full", accentClass)} aria-hidden />
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-700" />
      ))}
    </div>
  );
}

export function RevenueAnalyticsSection({
  scopeFilters,
}: {
  scopeFilters?: DashboardProductScopeFilters;
}) {
  const [period, setPeriod] = useState<RevenuePeriodValue>(DEFAULT_PERIOD);
  const [data, setData] = useState<AdminDashboardRevenueAnalytics | null>(null);
  const [verifiedManufacturers, setVerifiedManufacturers] =
    useState<DashboardAnalyticsWidgetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifiedLoading, setVerifiedLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRevenue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAdminDashboardRevenue(period, scopeFilters);
      setData(result);
    } catch (err) {
      if (isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
        setError("You do not have permission to view revenue analytics.");
      } else {
        setError(
          isAxiosError(err)
            ? formatApiError(err)
            : err instanceof Error
              ? err.message
              : "Failed to load revenue analytics."
        );
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period, scopeFilters]);

  useEffect(() => {
    void loadRevenue();
  }, [loadRevenue]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setVerifiedLoading(true);
      try {
        const verified = await fetchVerifiedVsUnverifiedManufacturers(scopeFilters ?? {});
        if (!cancelled) setVerifiedManufacturers(verified);
      } catch {
        if (!cancelled) setVerifiedManufacturers(null);
      } finally {
        if (!cancelled) setVerifiedLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [scopeFilters]);

  const totals = data?.periodTotals;
  const trend = data?.trend ?? [];
  const growth = data?.growth ?? [];
  const revenueScope = data?.appliedFilters?.revenueScope;
  const periodSelect = (
    <RevenuePeriodSelect value={period} onChange={setPeriod} disabled={loading} />
  );

  return (
    <section className="space-y-5" aria-labelledby="revenue-analytics-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="revenue-analytics-heading"
            className="text-[13px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
          >
            Revenue Analytics
          </h2>
          {revenueScope ? (
            <p className="mt-1 max-w-2xl text-xs text-gray-500 dark:text-gray-400">
              {String(revenueScope)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Revenue from completed payments in the selected period. Category and region filters
              apply when set above.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {periodSelect}
          {error ? (
            <button
              type="button"
              onClick={() => void loadRevenue()}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          ) : null}
        </div>
      </div>

      {error && !data ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      ) : (
        <>
          {loading && !data ? (
            <KpiSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RevenueKpiCard
                title="Registration"
                amount={totals?.registration.amount ?? 0}
                count={totals?.registration.count ?? 0}
                accentClass="bg-emerald-600"
                loading={loading}
              />
              <RevenueKpiCard
                title="Certification"
                amount={totals?.certification.amount ?? 0}
                count={totals?.certification.count ?? 0}
                accentClass="bg-blue-500"
                loading={loading}
              />
              <RevenueKpiCard
                title="Renewal"
                amount={totals?.renewal.amount ?? 0}
                count={totals?.renewal.count ?? 0}
                accentClass="bg-amber-500"
                loading={loading}
              />
              <RevenueKpiCard
                title="Total"
                amount={totals?.all.amount ?? 0}
                count={totals?.all.count ?? 0}
                accentClass="bg-gray-500"
                loading={loading}
              />
            </div>
          )}

          <RevenueTrendCard trend={trend} loading={loading} className="min-w-0" />

          <div className={dashboardEqualHeightGridClass}>
            <VerifiedManufacturersDonutCard
              data={verifiedManufacturers}
              loading={verifiedLoading}
              className="min-w-0"
            />
            <RevenueGrowthCard growth={growth} loading={loading} className="min-w-0" />
          </div>
        </>
      )}
    </section>
  );
}
