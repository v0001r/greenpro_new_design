import { api } from "@/lib/api";
import type {
  DashboardProductScopeFilters,
  DashboardTrendFilters,
} from "@/lib/dashboardFilterState";
import { buildDashboardStatsParams } from "@/lib/adminDashboardStats";

export type RevenueTotalBucket = {
  amount: number;
  count: number;
  gstAmount?: number;
  tdsAmount?: number;
};

export type RevenueTimeSeriesPoint = {
  bucket: string;
  amount: number;
};

export type RevenueTimeSeriesSeries = {
  label: string;
  points: RevenueTimeSeriesPoint[];
};

export type RevenueWeeklyByTypeRow = {
  bucket: string;
  registration: number;
  certification: number;
  renewal: number;
  total: number;
};

export type RevenueAnalytics = {
  appliedFilters: {
    revenueScope?: string;
    [key: string]: unknown;
  };
  periodTotals: {
    registration: RevenueTotalBucket;
    certification: RevenueTotalBucket;
    renewal: RevenueTotalBucket;
    all: RevenueTotalBucket;
  };
  charts: {
    granularity: string;
    weeklyByType: RevenueWeeklyByTypeRow[];
    timeSeries: {
      registration: RevenueTimeSeriesSeries;
      certification: RevenueTimeSeriesSeries;
      renew: RevenueTimeSeriesSeries;
      total?: RevenueTimeSeriesSeries;
    };
  };
};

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

function parseTotalBucket(raw: unknown): RevenueTotalBucket {
  const o = record(raw);
  return {
    amount: num(o.amount),
    count: num(o.count),
    ...(o.gstAmount != null ? { gstAmount: num(o.gstAmount) } : {}),
    ...(o.tdsAmount != null ? { tdsAmount: num(o.tdsAmount) } : {}),
  };
}

function parsePeriodTotals(raw: unknown): RevenueAnalytics["periodTotals"] {
  const o = record(raw);
  const periodTotals = record(o.periodTotals);
  const legacyTotals = record(o.totals);
  const source = Object.keys(periodTotals).length ? periodTotals : legacyTotals;
  return {
    registration: parseTotalBucket(source.registration),
    certification: parseTotalBucket(source.certification),
    renewal: parseTotalBucket(source.renewal ?? source.renew),
    all: parseTotalBucket(source.all),
  };
}

function parseTimeSeriesSeries(raw: unknown, fallbackLabel: string): RevenueTimeSeriesSeries {
  const o = record(raw);
  const pointsRaw = Array.isArray(o.points) ? o.points : [];
  const points = pointsRaw.map((p) => {
    const row = record(p);
    return {
      bucket: str(row.bucket) || str(row.label) || "—",
      amount: num(row.amount),
    };
  });
  return {
    label: str(o.label) || fallbackLabel,
    points,
  };
}

function parseWeeklyByType(raw: unknown): RevenueWeeklyByTypeRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const row = record(item);
    return {
      bucket: str(row.bucket) || str(row.label) || "—",
      registration: num(row.registration),
      certification: num(row.certification),
      renewal: num(row.renewal ?? row.renew),
      total: num(row.total),
    };
  });
}

function buildWeeklyFromTimeSeries(
  timeSeries: RevenueAnalytics["charts"]["timeSeries"]
): RevenueWeeklyByTypeRow[] {
  const buckets = new Set<string>();
  for (const series of [
    timeSeries.registration,
    timeSeries.certification,
    timeSeries.renew,
    ...(timeSeries.total ? [timeSeries.total] : []),
  ]) {
    for (const p of series.points) buckets.add(p.bucket);
  }
  const order: string[] = [];
  for (const series of [
    timeSeries.registration,
    timeSeries.certification,
    timeSeries.renew,
  ]) {
    for (const p of series.points) {
      if (!order.includes(p.bucket)) order.push(p.bucket);
    }
  }
  for (const b of buckets) {
    if (!order.includes(b)) order.push(b);
  }

  const mapAmount = (series: RevenueTimeSeriesSeries) => {
    const m = new Map(series.points.map((p) => [p.bucket, p.amount]));
    return (bucket: string) => m.get(bucket) ?? 0;
  };
  const reg = mapAmount(timeSeries.registration);
  const cert = mapAmount(timeSeries.certification);
  const renew = mapAmount(timeSeries.renew);
  const tot = timeSeries.total ? mapAmount(timeSeries.total) : null;

  return order.map((bucket) => ({
    bucket,
    registration: reg(bucket),
    certification: cert(bucket),
    renewal: renew(bucket),
    total: tot ? tot(bucket) : reg(bucket) + cert(bucket) + renew(bucket),
  }));
}

export function parseRevenueAnalyticsResponse(raw: unknown): RevenueAnalytics {
  const root = record(raw);
  const data = record(root.data ?? root);

  const chartsRaw = record(data.charts);
  const timeSeriesRaw = record(chartsRaw.timeSeries);

  const timeSeries = {
    registration: parseTimeSeriesSeries(timeSeriesRaw.registration, "Registration"),
    certification: parseTimeSeriesSeries(timeSeriesRaw.certification, "Certification"),
    renew: parseTimeSeriesSeries(timeSeriesRaw.renew ?? timeSeriesRaw.renewal, "Renewal"),
    ...(timeSeriesRaw.total
      ? { total: parseTimeSeriesSeries(timeSeriesRaw.total, "Total") }
      : {}),
  };

  const weeklyByType = parseWeeklyByType(chartsRaw.weeklyByType);
  const weeklyRows =
    weeklyByType.length > 0 ? weeklyByType : buildWeeklyFromTimeSeries(timeSeries);

  return {
    appliedFilters:
      data.appliedFilters && typeof data.appliedFilters === "object"
        ? (data.appliedFilters as RevenueAnalytics["appliedFilters"])
        : {},
    periodTotals: parsePeriodTotals(data),
    charts: {
      granularity: str(chartsRaw.granularity) || "Week",
      weeklyByType: weeklyRows,
      timeSeries,
    },
  };
}

/** Revenue: scope + trend dates; defaults period=this_week, granularity=weekly. */
export function buildRevenueAnalyticsParams(
  scope: DashboardProductScopeFilters = {},
  trends?: DashboardTrendFilters
): Record<string, string | number> {
  const params = buildDashboardStatsParams(scope, trends);
  if (!params.period) params.period = "this_week";
  params.granularity = "weekly";
  return params;
}

export async function fetchRevenueAnalytics(
  scope: DashboardProductScopeFilters = {},
  trends?: DashboardTrendFilters
): Promise<RevenueAnalytics> {
  const params = buildRevenueAnalyticsParams(scope, trends);
  const { data } = await api.get<unknown>("/admin/dashboard/revenue-analytics", { params });
  return parseRevenueAnalyticsResponse(data);
}

export function unionTimeSeriesBuckets(
  seriesList: RevenueTimeSeriesSeries[]
): string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const series of seriesList) {
    for (const p of series.points) {
      if (!seen.has(p.bucket)) {
        seen.add(p.bucket);
        order.push(p.bucket);
      }
    }
  }
  return order;
}

export function buildAlignedTimeSeriesChartRows(
  buckets: string[],
  timeSeries: RevenueAnalytics["charts"]["timeSeries"]
): Array<Record<string, string | number>> {
  const lookup = (series: RevenueTimeSeriesSeries) => {
    const map = new Map(series.points.map((p) => [p.bucket, p.amount]));
    return buckets.map((b) => map.get(b) ?? 0);
  };

  const registration = lookup(timeSeries.registration);
  const certification = lookup(timeSeries.certification);
  const renewal = lookup(timeSeries.renew);
  const total = timeSeries.total ? lookup(timeSeries.total) : null;

  return buckets.map((bucket, i) => {
    const row: Record<string, string | number> = {
      bucket,
      registration: registration[i] ?? 0,
      certification: certification[i] ?? 0,
      renewal: renewal[i] ?? 0,
    };
    if (total) row.total = total[i] ?? 0;
    return row;
  });
}
