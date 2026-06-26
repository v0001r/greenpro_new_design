import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type DashboardAnalyticsWidgetKey =
  | "certifiedVsUncertified"
  | "verifiedVsUnverifiedManufacturers"
  | "expiredProductsImpact"
  | "rejectedProductsAnalytics";

export type DashboardAnalyticsChartPoint = {
  key: string;
  label: string;
  count: number;
};

export type DashboardAnalyticsWidgetData = {
  totals: Record<string, number>;
  chart: DashboardAnalyticsChartPoint[];
};

type DashboardAnalyticsApiResponse = {
  message?: string;
  data?: {
    totals?: Record<string, unknown> | null;
    chart?: Array<{
      key?: unknown;
      label?: unknown;
      count?: unknown;
    }> | null;
  } | null;
};

export const DASHBOARD_ANALYTICS_ENDPOINTS: Record<DashboardAnalyticsWidgetKey, string> = {
  certifiedVsUncertified: "/admin/dashboard/certified-vs-uncertified-products",
  verifiedVsUnverifiedManufacturers: "/admin/dashboard/verified-vs-unverified-manufacturers",
  expiredProductsImpact: "/admin/dashboard/expired-products-impact",
  rejectedProductsAnalytics: "/admin/dashboard/rejected-products-analytics",
};

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function parseDashboardAnalyticsResponse(
  payload: unknown
): DashboardAnalyticsWidgetData {
  const root = safeRecord(payload) as DashboardAnalyticsApiResponse;
  const data = safeRecord(root.data);
  const totalsRaw = safeRecord(data.totals);
  const chartRaw = Array.isArray(data.chart) ? data.chart : [];

  const totals: Record<string, number> = {};
  Object.entries(totalsRaw).forEach(([key, value]) => {
    totals[key] = num(value);
  });

  const chart = chartRaw.map((row) => ({
    key: String(row?.key ?? "").trim(),
    label: String(row?.label ?? "").trim() || String(row?.key ?? "").trim() || "Unknown",
    count: num(row?.count),
  }));

  return { totals, chart };
}

export function serializeDashboardAnalyticsFilters(
  filters: AdminDashboardFilters
): Record<string, string | number> {
  return adminDashboardFiltersToParams(filters);
}

export async function fetchDashboardAnalyticsWidget(
  key: DashboardAnalyticsWidgetKey,
  filters: AdminDashboardFilters
): Promise<DashboardAnalyticsWidgetData> {
  const params = serializeDashboardAnalyticsFilters(filters);
  const { data } = await api.get<DashboardAnalyticsApiResponse>(
    DASHBOARD_ANALYTICS_ENDPOINTS[key],
    { params }
  );
  return parseDashboardAnalyticsResponse(data);
}

export async function fetchAllDashboardAnalyticsWidgets(
  filters: AdminDashboardFilters
): Promise<Record<DashboardAnalyticsWidgetKey, DashboardAnalyticsWidgetData>> {
  const params = serializeDashboardAnalyticsFilters(filters);
  const keys = Object.keys(DASHBOARD_ANALYTICS_ENDPOINTS) as DashboardAnalyticsWidgetKey[];

  const results = await Promise.all(
    keys.map(async (key) => {
      const { data } = await api.get<DashboardAnalyticsApiResponse>(
        DASHBOARD_ANALYTICS_ENDPOINTS[key],
        { params }
      );
      return [key, parseDashboardAnalyticsResponse(data)] as const;
    })
  );

  return Object.fromEntries(results) as Record<
    DashboardAnalyticsWidgetKey,
    DashboardAnalyticsWidgetData
  >;
}
