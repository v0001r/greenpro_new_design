import { isAxiosError } from "axios";
import {
  dashboardFilterUiToScope,
  dashboardFilterUiToTrends,
  type DashboardFilterUiState,
} from "@/lib/dashboardFilterState";
import {
  fetchAdminDashboardMetrics,
  type AdminDashboardMetrics,
} from "@/lib/adminDashboardMetrics";
import {
  fetchDashboardStats,
  type DashboardStats,
} from "@/lib/adminDashboardStats";
import { fetchRevenueAnalytics, type RevenueAnalytics } from "@/lib/revenueAnalyticsApi";
import { formatApiError } from "@/lib/formatApiError";

export type DashboardPageData = {
  stats: DashboardStats;
  metrics: AdminDashboardMetrics | null;
  revenue: RevenueAnalytics | null;
};

export type DashboardPageDataResult = DashboardPageData & {
  revenueError?: string;
  metricsError?: string;
};

export async function fetchDashboardPageData(
  filterUi: DashboardFilterUiState,
  options?: { includeRevenue?: boolean; includeMetrics?: boolean }
): Promise<DashboardPageDataResult> {
  const scope = dashboardFilterUiToScope(filterUi);
  const trends = dashboardFilterUiToTrends(filterUi);
  const includeRevenue = options?.includeRevenue !== false;
  const includeMetrics = options?.includeMetrics !== false;

  const [statsResult, metricsResult, revenueResult] = await Promise.allSettled([
    fetchDashboardStats(scope, trends),
    includeMetrics ? fetchAdminDashboardMetrics(scope) : Promise.resolve(null),
    includeRevenue ? fetchRevenueAnalytics(scope, trends) : Promise.resolve(null),
  ]);

  if (statsResult.status === "rejected") {
    throw statsResult.reason;
  }

  let metricsError: string | undefined;
  let metrics: AdminDashboardMetrics | null = null;
  if (metricsResult.status === "fulfilled") {
    metrics = metricsResult.value;
  } else if (includeMetrics) {
    metricsError = isAxiosError(metricsResult.reason)
      ? formatApiError(metricsResult.reason)
      : metricsResult.reason instanceof Error
        ? metricsResult.reason.message
        : "Failed to load dashboard KPIs.";
  }

  let revenueError: string | undefined;
  let revenue: RevenueAnalytics | null = null;
  if (revenueResult.status === "fulfilled") {
    revenue = revenueResult.value;
  } else if (includeRevenue) {
    revenueError = isAxiosError(revenueResult.reason)
      ? formatApiError(revenueResult.reason)
      : revenueResult.reason instanceof Error
        ? revenueResult.reason.message
        : "Failed to load revenue analytics.";
  }

  return {
    stats: statsResult.value,
    metrics,
    revenue,
    ...(metricsError ? { metricsError } : {}),
    ...(revenueError ? { revenueError } : {}),
  };
}
