import type { AdminDashboardFilters } from "@/lib/adminDashboardFilters";

/** UI filter values (API query shapes / sentinel "all"). */
export type DashboardFilterUiState = {
  period: string;
  year: string;
  month: string;
  quarter: string;
  granularity: string;
  categoryId: string;
  region: string;
  productStatus: string;
};

export const DEFAULT_DASHBOARD_FILTER_UI: DashboardFilterUiState = {
  period: "this_week",
  year: "all",
  month: "all",
  quarter: "all",
  granularity: "monthly",
  categoryId: "",
  region: "all",
  productStatus: "all",
};

/** Scope filters — affect product counts on /stats (not period/year/month/quarter). */
export type DashboardProductScopeFilters = {
  categoryId?: string;
  region?: AdminDashboardFilters["region"];
  productStatus?: AdminDashboardFilters["productStatus"];
};

/** Date filters — trend series on /stats and revenue analytics only. */
export type DashboardTrendFilters = {
  period?: AdminDashboardFilters["period"];
  year?: number;
  month?: number;
  quarter?: 1 | 2 | 3 | 4;
  granularity?: AdminDashboardFilters["granularity"];
};

export function dashboardFilterUiToScope(
  filters: DashboardFilterUiState
): DashboardProductScopeFilters {
  const out: DashboardProductScopeFilters = {};

  const categoryId = filters.categoryId.trim();
  if (categoryId) out.categoryId = categoryId;

  if (filters.region && filters.region !== "all") {
    out.region = filters.region as DashboardProductScopeFilters["region"];
  }

  if (filters.productStatus && filters.productStatus !== "all") {
    out.productStatus = filters.productStatus as DashboardProductScopeFilters["productStatus"];
  }

  return out;
}

export function dashboardFilterUiToTrends(
  filters: DashboardFilterUiState
): DashboardTrendFilters {
  const out: DashboardTrendFilters = {};

  if (filters.period) {
    out.period = filters.period as DashboardTrendFilters["period"];
  }

  if (filters.year && filters.year !== "all") {
    const y = Number(filters.year);
    if (Number.isFinite(y)) out.year = y;
  }

  if (filters.month && filters.month !== "all") {
    const m = Number(filters.month);
    if (Number.isFinite(m) && m >= 1 && m <= 12) out.month = m;
  }

  if (filters.quarter && filters.quarter !== "all") {
    const q = Number(filters.quarter) as 1 | 2 | 3 | 4;
    if (q >= 1 && q <= 4) out.quarter = q;
  }

  if (filters.granularity) {
    out.granularity = filters.granularity as DashboardTrendFilters["granularity"];
  }

  return out;
}

/** @deprecated Use dashboardFilterUiToScope + dashboardFilterUiToTrends */
export function dashboardFilterUiToApi(filters: DashboardFilterUiState): AdminDashboardFilters {
  return {
    ...dashboardFilterUiToScope(filters),
    ...dashboardFilterUiToTrends(filters),
  };
}
