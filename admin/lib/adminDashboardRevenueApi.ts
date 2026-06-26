import { api } from "@/lib/api";
import type { DashboardProductScopeFilters } from "@/lib/dashboardFilterState";

export type RevenuePaymentTypeKey = "registration" | "certification" | "renew";

export type RevenueChartSlice = {
  key: RevenuePaymentTypeKey;
  label: string;
  amount: number;
  count: number;
  percentage?: number;
};

export type RevenueDistributionWidget = {
  totalRevenue: number;
  totalCount: number;
  currency: "INR";
  centerLabel: string;
  segments: RevenueChartSlice[];
};

export type RevenueWeeklyComparisonPoint = {
  week: string;
  currentAmount: number;
  previousAmount: number;
  currentCount: number;
  previousCount: number;
};

export type RevenueWeeklyComparisonWidget = {
  currentPeriodLabel: string;
  previousPeriodLabel: string;
  buckets: RevenueWeeklyComparisonPoint[];
};

export type RevenuePeriodTotals = {
  registration: { amount: number; count: number };
  certification: { amount: number; count: number };
  renewal: { amount: number; count: number };
  all: { amount: number; count: number };
};

export type RevenueTrendPoint = {
  month: string;
  registration: number;
  certification: number;
  renewal: number;
};

export type RevenueGrowthPoint = {
  month: string;
  current: number;
  previous: number;
};

export type AdminDashboardRevenueAnalytics = {
  appliedFilters: Record<string, unknown> & {
    period?: string | null;
    revenueScope?: string;
    dateRange?: { from: string; to: string } | null;
    granularity?: string;
  };
  distribution: RevenueDistributionWidget;
  weeklyComparison: RevenueWeeklyComparisonWidget;
  periodTotals: RevenuePeriodTotals;
  trend: RevenueTrendPoint[];
  growth: RevenueGrowthPoint[];
};

export const REVENUE_PERIOD_OPTIONS = [
  { value: "this_week", label: "This Week" },
  { value: "last_week", label: "Last Week" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
] as const;

export type RevenuePeriodValue = (typeof REVENUE_PERIOD_OPTIONS)[number]["value"];

const SEGMENT_ORDER: RevenuePaymentTypeKey[] = ["registration", "certification", "renew"];

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function str(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

function record(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseSlice(raw: unknown): RevenueChartSlice | null {
  const r = record(raw);
  const key = str(r.key).toLowerCase() as RevenuePaymentTypeKey;
  if (key !== "registration" && key !== "certification" && key !== "renew") return null;
  return {
    key,
    label: str(r.label) || key,
    amount: num(r.amount),
    count: num(r.count),
    ...(r.percentage != null ? { percentage: num(r.percentage) } : {}),
  };
}

function parseDistribution(raw: unknown): RevenueDistributionWidget {
  const o = record(raw);
  const segmentsRaw = Array.isArray(o.segments) ? o.segments : [];
  const byKey = new Map<RevenuePaymentTypeKey, RevenueChartSlice>();
  for (const item of segmentsRaw) {
    const slice = parseSlice(item);
    if (slice) byKey.set(slice.key, slice);
  }

  const totalRevenue = num(o.totalRevenue);
  const segments: RevenueChartSlice[] = SEGMENT_ORDER.map((key) => {
    const existing = byKey.get(key);
    if (existing) {
      const pct =
        existing.percentage != null && existing.percentage > 0
          ? existing.percentage
          : totalRevenue > 0
            ? (existing.amount / totalRevenue) * 100
            : 0;
      return { ...existing, percentage: Math.round(pct * 10) / 10 };
    }
    const labels: Record<RevenuePaymentTypeKey, string> = {
      registration: "Registration Fee",
      certification: "Certificate Fee",
      renew: "Renew Payment",
    };
    return {
      key,
      label: labels[key],
      amount: 0,
      count: 0,
      percentage: 0,
    };
  });

  return {
    totalRevenue,
    totalCount: num(o.totalCount),
    currency: "INR",
    centerLabel: str(o.centerLabel) || "Total Revenue",
    segments,
  };
}

function parseWeeklyComparison(raw: unknown): RevenueWeeklyComparisonWidget {
  const o = record(raw);
  const buckets = Array.isArray(o.buckets)
    ? o.buckets.map((item) => {
        const r = record(item);
        return {
          week: str(r.week) || "—",
          currentAmount: num(r.currentAmount),
          previousAmount: num(r.previousAmount),
          currentCount: num(r.currentCount),
          previousCount: num(r.previousCount),
        };
      })
    : [];

  return {
    currentPeriodLabel: str(o.currentPeriodLabel) || "Current period",
    previousPeriodLabel: str(o.previousPeriodLabel) || "Previous period",
    buckets,
  };
}

function parsePeriodTotals(raw: unknown): RevenuePeriodTotals {
  const o = record(raw);
  const periodTotals = record(o.periodTotals);
  const source = Object.keys(periodTotals).length ? periodTotals : o;
  const bucket = (key: string) => {
    const b = record(source[key]);
    return { amount: num(b.amount), count: num(b.count) };
  };
  return {
    registration: bucket("registration"),
    certification: bucket("certification"),
    renewal: bucket("renewal") ?? bucket("renew"),
    all: bucket("all"),
  };
}

function parseRevenueTrendRows(raw: unknown): RevenueTrendPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const r = record(item);
      const month = str(r.month ?? r.bucket ?? r.label);
      if (!month) return null;
      return {
        month,
        registration: num(r.registration),
        certification: num(r.certification),
        renewal: num(r.renewal ?? r.renew),
      };
    })
    .filter((x): x is RevenueTrendPoint => !!x);
}

function parseRevenueTrendFromTimeSeries(chartsRaw: Record<string, unknown>): RevenueTrendPoint[] {
  const timeSeriesRaw = record(chartsRaw.timeSeries);
  const seriesKeys = ["registration", "certification", "renew", "renewal"] as const;
  const buckets: string[] = [];
  const bucketSet = new Set<string>();

  for (const key of seriesKeys) {
    const series = record(timeSeriesRaw[key]);
    const points = Array.isArray(series.points) ? series.points : [];
    for (const point of points) {
      const row = record(point);
      const bucket = str(row.bucket ?? row.label);
      if (bucket && !bucketSet.has(bucket)) {
        bucketSet.add(bucket);
        buckets.push(bucket);
      }
    }
  }

  const amountAt = (seriesKey: string, bucket: string) => {
    const series = record(timeSeriesRaw[seriesKey]);
    const points = Array.isArray(series.points) ? series.points : [];
    const match = points.find((p) => str(record(p).bucket ?? record(p).label) === bucket);
    return match ? num(record(match).amount) : 0;
  };

  return buckets.map((bucket) => ({
    month: bucket,
    registration: amountAt("registration", bucket),
    certification: amountAt("certification", bucket),
    renewal: amountAt("renewal", bucket) || amountAt("renew", bucket),
  }));
}

function parseRevenueTrend(data: Record<string, unknown>): RevenueTrendPoint[] {
  const direct = parseRevenueTrendRows(data.trend ?? data.revenueTrend ?? data.monthlyTrend);
  if (direct.length > 0) return direct;

  const charts = record(data.charts);
  const monthly = parseRevenueTrendRows(charts.monthlyByType);
  if (monthly.length > 0) return monthly;

  const weekly = parseRevenueTrendRows(charts.weeklyByType);
  if (weekly.length > 0) return weekly;

  return parseRevenueTrendFromTimeSeries(charts);
}

function parseRevenueGrowthRows(raw: unknown): RevenueGrowthPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const r = record(item);
      const month = str(r.month ?? r.bucket ?? r.week ?? r.label);
      if (!month) return null;
      return {
        month,
        current: num(r.current ?? r.currentAmount ?? r.currentYear),
        previous: num(r.previous ?? r.previousAmount ?? r.previousYear),
      };
    })
    .filter((x): x is RevenueGrowthPoint => !!x);
}

function parseRevenueGrowth(
  data: Record<string, unknown>,
  weeklyComparison: RevenueWeeklyComparisonWidget
): RevenueGrowthPoint[] {
  const direct = parseRevenueGrowthRows(
    data.revenueGrowth ?? data.growth ?? data.yearComparison
  );
  if (direct.length > 0) return direct;

  const comparison = parseRevenueGrowthRows(data.comparison);
  if (comparison.length > 0) return comparison;

  if (weeklyComparison.buckets.length === 0) return [];

  return weeklyComparison.buckets.map((b) => ({
    month: b.week,
    current: b.currentAmount,
    previous: b.previousAmount,
  }));
}

export function parseAdminDashboardRevenueResponse(raw: unknown): AdminDashboardRevenueAnalytics {
  const root = record(raw);
  const data = record(root.data ?? root);
  const weeklyComparison = parseWeeklyComparison(data.weeklyComparison);

  return {
    appliedFilters:
      data.appliedFilters && typeof data.appliedFilters === "object"
        ? (data.appliedFilters as AdminDashboardRevenueAnalytics["appliedFilters"])
        : {},
    distribution: parseDistribution(data.distribution),
    weeklyComparison,
    periodTotals: parsePeriodTotals(data.periodTotals ?? data),
    trend: parseRevenueTrend(data),
    growth: parseRevenueGrowth(data, weeklyComparison),
  };
}

export function buildAdminDashboardRevenueParams(
  period: RevenuePeriodValue,
  scope?: DashboardProductScopeFilters
): Record<string, string | number> {
  const params: Record<string, string | number> = { period };
  if (scope?.categoryId) params.categoryId = scope.categoryId;
  if (scope?.region) params.region = scope.region;
  if (scope?.productStatus) params.productStatus = scope.productStatus;
  return params;
}

export async function fetchAdminDashboardRevenue(
  period: RevenuePeriodValue,
  scope?: DashboardProductScopeFilters
): Promise<AdminDashboardRevenueAnalytics> {
  const params = buildAdminDashboardRevenueParams(period, scope);
  try {
    const { data } = await api.get<unknown>("/admin/dashboard/revenue", { params });
    return parseAdminDashboardRevenueResponse(data);
  } catch (err: unknown) {
    const axiosErr = err as { response?: { status?: number } };
    if (axiosErr.response?.status === 404) {
      const { data } = await api.get<unknown>("/admin/dashboard/revenue-analytics", { params });
      return parseAdminDashboardRevenueResponse(data);
    }
    throw err;
  }
}

/** INR for donut centre and chart axes (₹8.3L style). */
export function formatRevenueInr(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n) || n === 0) return "₹0";
  const abs = Math.abs(n);
  if (abs >= 100_000) {
    const lakhs = n / 100_000;
    return `₹${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)}L`;
  }
  if (abs >= 1_000) {
    return `₹${(n / 1_000).toFixed(1)}K`;
  }
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatRevenueListAmount(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n) || n === 0) return "₹0";
  if (n >= 100_000) {
    return `₹${(n / 100_000).toFixed(1)}L`;
  }
  if (n >= 1_000) {
    return `₹${(n / 1_000).toFixed(1)}K`;
  }
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
