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
import { dashboardEqualHeightGridClass } from "@/lib/adminDashboardUi";
import { formatApiError } from "@/lib/formatApiError";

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

export function RevenueChartsSection({
  scopeFilters,
}: {
  scopeFilters?: DashboardProductScopeFilters;
}) {
  const [period, setPeriod] = useState<RevenuePeriodValue>(DEFAULT_PERIOD);
  const [data, setData] = useState<Pick<AdminDashboardRevenueAnalytics, "trend" | "growth"> | null>(
    null
  );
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
      setData({ trend: result.trend ?? [], growth: result.growth ?? [] });
    } catch (err) {
      if (isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
        setError("You do not have permission to view revenue analytics.");
      } else {
        setError(
          isAxiosError(err)
            ? formatApiError(err)
            : err instanceof Error
              ? err.message
              : "Failed to load revenue charts."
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

  const periodSelect = <RevenuePeriodSelect value={period} onChange={setPeriod} disabled={loading} />;
  const trend = data?.trend ?? [];
  const growth = data?.growth ?? [];
  const chartsBusy = loading || verifiedLoading;

  return (
    <section className="space-y-5" aria-labelledby="revenue-charts-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="revenue-charts-heading"
          className="text-[13px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
        >
          Revenue charts
        </h2>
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

      {error && !loading && !data ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      ) : (
        <>
          <RevenueTrendCard trend={trend} loading={loading} className="min-w-0" />
          <div className={dashboardEqualHeightGridClass}>
            <VerifiedManufacturersDonutCard
              data={verifiedManufacturers}
              loading={chartsBusy}
              className="min-w-0"
            />
            <RevenueGrowthCard growth={growth} loading={loading} className="min-w-0" />
          </div>
        </>
      )}
    </section>
  );
}
