import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type DashboardAnalyticsFilters = AdminDashboardFilters;

export type DashboardAnalyticsChartPoint = {
  key: string;
  label: string;
  count: number;
};

export type DashboardAnalyticsWidgetData = {
  totals: Record<string, number>;
  chart: DashboardAnalyticsChartPoint[];
};

export type RejectedProductsTrendPoint = {
  month: string;
  count: number;
};

export type RejectedProductsAnalyticsData = DashboardAnalyticsWidgetData & {
  trend: RejectedProductsTrendPoint[];
};

export interface DashboardAnalyticsApiResponse {
  message?: string;
  data?: {
    totals?: Record<string, unknown>;
    chart?: Array<{
      key?: unknown;
      label?: unknown;
      count?: unknown;
    }>;
  };
}

export type DashboardAnalyticsWidgetKey =
  | "certifiedVsUncertified"
  | "verifiedVsUnverifiedManufacturers"
  | "expiredProductsImpact"
  | "rejectedProductsAnalytics";

export type DashboardAnalyticsBundle = Record<
  DashboardAnalyticsWidgetKey,
  DashboardAnalyticsWidgetData
>;

export const DASHBOARD_ANALYTICS_ENDPOINTS: Record<DashboardAnalyticsWidgetKey, string> = {
  certifiedVsUncertified: "/admin/dashboard/certified-vs-uncertified-products",
  verifiedVsUnverifiedManufacturers: "/admin/dashboard/verified-vs-unverified-manufacturers",
  expiredProductsImpact: "/admin/dashboard/expired-products-impact",
  rejectedProductsAnalytics: "/admin/dashboard/rejected-products-analytics",
};

function toNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toStringSafe(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

export function serializeDashboardAnalyticsFilters(
  filters: DashboardAnalyticsFilters = {}
): Record<string, string | number> {
  return adminDashboardFiltersToParams(filters);
}

export function parseDashboardAnalyticsResponse(raw: unknown): DashboardAnalyticsWidgetData {
  const root =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as DashboardAnalyticsApiResponse) : {};
  const payload = root.data && typeof root.data === "object" ? root.data : {};
  const totalsRaw =
    payload.totals && typeof payload.totals === "object" && !Array.isArray(payload.totals)
      ? payload.totals
      : {};
  const chartRaw = Array.isArray(payload.chart) ? payload.chart : [];

  const totals: Record<string, number> = {};
  for (const [k, v] of Object.entries(totalsRaw)) {
    totals[k] = toNumber(v);
  }

  const chart = chartRaw.map((row, idx) => {
    const key = toStringSafe(row.key) || `slice_${idx + 1}`;
    const label = toStringSafe(row.label) || key;
    return {
      key,
      label,
      count: toNumber(row.count),
    };
  });

  return { totals, chart };
}

function parseRejectedProductsTrend(raw: unknown): RejectedProductsTrendPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      const r =
        row && typeof row === "object" && !Array.isArray(row)
          ? (row as Record<string, unknown>)
          : {};
      const month = toStringSafe(r.month ?? r.label);
      if (!month) return null;
      return { month, count: toNumber(r.count) };
    })
    .filter((x): x is RejectedProductsTrendPoint => !!x);
}

export function parseRejectedProductsAnalyticsResponse(
  raw: unknown
): RejectedProductsAnalyticsData {
  const base = parseDashboardAnalyticsResponse(raw);
  const root =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as DashboardAnalyticsApiResponse) : {};
  const payload = root.data && typeof root.data === "object" ? root.data : {};
  const trendRaw =
    (payload as Record<string, unknown>).trend ??
    (payload as Record<string, unknown>).monthlyTrend ??
    (payload as Record<string, unknown>).rejectionTrend;

  return {
    ...base,
    trend: parseRejectedProductsTrend(trendRaw),
  };
}

async function fetchDashboardWidget(
  endpoint: string,
  filters: DashboardAnalyticsFilters = {}
): Promise<DashboardAnalyticsWidgetData> {
  const params = serializeDashboardAnalyticsFilters(filters);
  const { data } = await api.get(endpoint, { params });
  return parseDashboardAnalyticsResponse(data);
}

export function fetchCertifiedVsUncertifiedProducts(filters: DashboardAnalyticsFilters = {}) {
  return fetchDashboardWidget(DASHBOARD_ANALYTICS_ENDPOINTS.certifiedVsUncertified, filters);
}

export function fetchVerifiedVsUnverifiedManufacturers(filters: DashboardAnalyticsFilters = {}) {
  return fetchDashboardWidget(
    DASHBOARD_ANALYTICS_ENDPOINTS.verifiedVsUnverifiedManufacturers,
    filters
  );
}

export function fetchExpiredProductsImpact(filters: DashboardAnalyticsFilters = {}) {
  return fetchDashboardWidget(DASHBOARD_ANALYTICS_ENDPOINTS.expiredProductsImpact, filters);
}

export async function fetchRejectedProductsAnalytics(
  filters: DashboardAnalyticsFilters = {}
): Promise<RejectedProductsAnalyticsData> {
  const params = serializeDashboardAnalyticsFilters(filters);
  const { data } = await api.get(DASHBOARD_ANALYTICS_ENDPOINTS.rejectedProductsAnalytics, { params });
  return parseRejectedProductsAnalyticsResponse(data);
}

export async function fetchAllDashboardAnalyticsWidgets(
  filters: DashboardAnalyticsFilters = {}
): Promise<DashboardAnalyticsBundle> {
  const [
    certifiedVsUncertified,
    verifiedVsUnverifiedManufacturers,
    expiredProductsImpact,
    rejectedProductsAnalytics,
  ] = await Promise.all([
    fetchCertifiedVsUncertifiedProducts(filters),
    fetchVerifiedVsUnverifiedManufacturers(filters),
    fetchExpiredProductsImpact(filters),
    fetchRejectedProductsAnalytics(filters),
  ]);

  return {
    certifiedVsUncertified,
    verifiedVsUnverifiedManufacturers,
    expiredProductsImpact,
    rejectedProductsAnalytics,
  };
}
