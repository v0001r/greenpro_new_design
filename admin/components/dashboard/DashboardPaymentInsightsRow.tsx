"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Calendar } from "lucide-react";
import { PaymentStatusWidget } from "@/components/dashboard/PaymentStatusWidget";
import { RevenueByTypeCard } from "@/components/dashboard/RevenueByTypeCard";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import type { DashboardPaymentStatus } from "@/lib/adminDashboardOverviewApi";
import {
  fetchAdminDashboardRevenue,
  REVENUE_PERIOD_OPTIONS,
  type AdminDashboardRevenueAnalytics,
  type RevenuePeriodValue,
} from "@/lib/adminDashboardRevenueApi";
import type { DashboardProductScopeFilters } from "@/lib/dashboardFilterState";
import { formatApiError } from "@/lib/formatApiError";
import { dashboardEqualHeightGridClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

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

export function DashboardPaymentInsightsRow({
  paymentStatus,
  overviewLoading,
  scopeFilters,
  canViewRevenue,
}: {
  paymentStatus: DashboardPaymentStatus | null;
  overviewLoading?: boolean;
  scopeFilters?: DashboardProductScopeFilters;
  canViewRevenue: boolean;
}) {
  const [period, setPeriod] = useState<RevenuePeriodValue>(DEFAULT_REVENUE_PERIOD);
  const [revenueData, setRevenueData] = useState<AdminDashboardRevenueAnalytics | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(canViewRevenue);
  const [revenueError, setRevenueError] = useState<string | null>(null);

  const loadRevenue = useCallback(async () => {
    if (!canViewRevenue) return;
    setRevenueLoading(true);
    setRevenueError(null);
    try {
      const result = await fetchAdminDashboardRevenue(period, scopeFilters);
      setRevenueData(result);
    } catch (err) {
      if (isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
        setRevenueError("You do not have permission to view revenue analytics.");
      } else {
        setRevenueError(
          isAxiosError(err)
            ? formatApiError(err)
            : err instanceof Error
              ? err.message
              : "Failed to load revenue by type."
        );
      }
      setRevenueData(null);
    } finally {
      setRevenueLoading(false);
    }
  }, [canViewRevenue, period, scopeFilters]);

  useEffect(() => {
    void loadRevenue();
  }, [loadRevenue]);

  const periodSelect = (
    <RevenuePeriodSelect value={period} onChange={setPeriod} disabled={revenueLoading} />
  );

  return (
    <div
      className={cn(
        dashboardEqualHeightGridClass,
        !canViewRevenue && "lg:grid-cols-1"
      )}
    >
      <PaymentStatusWidget data={paymentStatus} loading={overviewLoading} />
      {canViewRevenue ? (
        revenueError && !revenueData ? (
          <div
            role="alert"
            className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-4 text-center text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
          >
            <p>{revenueError}</p>
            <button
              type="button"
              onClick={() => void loadRevenue()}
              className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-red-50 dark:border-red-700 dark:bg-transparent"
            >
              Retry
            </button>
          </div>
        ) : (
          <RevenueByTypeCard
            data={revenueData}
            loading={revenueLoading}
            periodSelect={periodSelect}
            className="min-w-0"
          />
        )
      ) : null}
    </div>
  );
}
