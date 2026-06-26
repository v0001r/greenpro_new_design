/** Query params for GET /admin/dashboard/metrics (and future chart endpoints). */
export interface AdminDashboardFilters {
  period?: "this_week" | "this_month" | "this_quarter" | "this_year";
  year?: number;
  month?: number;
  quarter?: 1 | 2 | 3 | 4;
  /** Product workflow status labels from the global filter bar. */
  productStatus?: "active" | "pending" | "completed" | "overdue";
  categoryId?: string;
  region?: "north" | "south" | "east" | "west";
  /** Chart granularity for time-series widgets. */
  granularity?: "monthly" | "weekly" | "quarterly";
}

const PERIOD_MAP: Record<string, AdminDashboardFilters["period"]> = {
  "This Week": "this_week",
  "This Month": "this_month",
  "This Quarter": "this_quarter",
  "This Year": "this_year",
};

const MONTH_MAP: Record<string, number> = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

const QUARTER_MAP: Record<string, 1 | 2 | 3 | 4> = {
  Q1: 1,
  Q2: 2,
  Q3: 3,
  Q4: 4,
};

const PRODUCT_STATUS_MAP: Record<string, AdminDashboardFilters["productStatus"]> = {
  Active: "active",
  Pending: "pending",
  Completed: "completed",
  Overdue: "overdue",
};

const REGION_MAP: Record<string, AdminDashboardFilters["region"]> = {
  North: "north",
  South: "south",
  East: "east",
  West: "west",
};

export function buildAdminDashboardFilters(ui: {
  globalPeriod: string;
  globalYear: string;
  globalMonth: string;
  globalQuarter?: string;
  globalProductStatus?: string;
  globalCategoryId?: string;
  globalRegion?: string;
  chartGranularity?: string;
}): AdminDashboardFilters {
  const filters: AdminDashboardFilters = {};

  const period = PERIOD_MAP[ui.globalPeriod];
  if (period) filters.period = period;

  if (ui.globalYear !== "All Years") {
    const y = Number(ui.globalYear);
    if (Number.isFinite(y)) filters.year = y;
  }

  if (ui.globalMonth !== "All Months") {
    const m = MONTH_MAP[ui.globalMonth];
    if (m) filters.month = m;
  }

  if (ui.globalQuarter && ui.globalQuarter !== "All Quarters") {
    const q = QUARTER_MAP[ui.globalQuarter];
    if (q) filters.quarter = q;
  }

  if (ui.globalProductStatus && ui.globalProductStatus !== "All Statuses") {
    const status = PRODUCT_STATUS_MAP[ui.globalProductStatus];
    if (status) filters.productStatus = status;
  }

  const categoryId = ui.globalCategoryId?.trim();
  if (categoryId) {
    filters.categoryId = categoryId;
  }

  if (ui.globalRegion && ui.globalRegion !== "All Regions") {
    const region = REGION_MAP[ui.globalRegion];
    if (region) filters.region = region;
  }

  const g = ui.chartGranularity?.toLowerCase();
  if (g === "weekly" || g === "monthly" || g === "quarterly") {
    filters.granularity = g;
  }

  return filters;
}

export function adminDashboardFiltersToParams(
  filters: AdminDashboardFilters
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (filters.period) params.period = filters.period;
  if (filters.year != null) params.year = filters.year;
  if (filters.month != null) params.month = filters.month;
  if (filters.quarter != null) params.quarter = filters.quarter;
  if (filters.productStatus) params.productStatus = filters.productStatus;
  if (filters.categoryId) params.categoryId = filters.categoryId;
  if (filters.region) params.region = filters.region;
  if (filters.granularity) params.granularity = filters.granularity;
  return params;
}
