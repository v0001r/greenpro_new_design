import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type RejectionTrendChartPoint = {
  label: string;
  year: number;
  month: number;
  count: number;
};

export type RejectionTrendWidget = {
  title: string;
  subtitle: string;
  granularity: string;
  totals: {
    rejectedInRange: number;
    totalRejected: number;
  };
  chart: RejectionTrendChartPoint[];
  yAxis: {
    min: number;
    suggestedMax: number;
  };
};

export const EMPTY_REJECTION_TREND: RejectionTrendWidget = {
  title: "Rejection Trend",
  subtitle: "Monthly rejected product volume",
  granularity: "monthly",
  totals: { rejectedInRange: 0, totalRejected: 0 },
  chart: [],
  yAxis: { min: 0, suggestedMax: 1 },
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

function parseChartPoints(raw: unknown): RejectionTrendChartPoint[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      const r = record(item);
      const label = str(r.label ?? r.month);
      if (!label) return null;
      return {
        label,
        year: num(r.year),
        month: num(r.month) || idx + 1,
        count: num(r.count),
      };
    })
    .filter((x): x is RejectionTrendChartPoint => !!x);
}

function parseYAxis(raw: unknown, chart: RejectionTrendChartPoint[]): RejectionTrendWidget["yAxis"] {
  const o = record(raw);
  const min = num(o.min);
  const fromApi = num(o.suggestedMax ?? o.max);
  const peak = chart.reduce((max, row) => Math.max(max, row.count), 0);
  const suggestedMax = Math.max(1, fromApi || peak);
  return { min, suggestedMax };
}

function parseTotals(raw: unknown): RejectionTrendWidget["totals"] {
  const o = record(raw);
  return {
    rejectedInRange: num(o.rejectedInRange ?? o.inRange ?? o.range),
    totalRejected: num(o.totalRejected ?? o.total ?? o.rejected),
  };
}

/** Normalize overview, stats, or standalone rejection-trend payloads. */
export function parseRejectionTrendResponse(raw: unknown): RejectionTrendWidget {
  const root = record(raw);
  const data = record(root.data ?? root);
  const charts = record(data.charts);
  const payload = record(data.rejectionTrend ?? charts.rejectionTrend ?? data);

  const chart = parseChartPoints(payload.chart ?? payload.trend ?? payload.monthlyTrend);
  const yAxis = parseYAxis(payload.yAxis, chart);

  return {
    title: str(payload.title) || EMPTY_REJECTION_TREND.title,
    subtitle: str(payload.subtitle) || EMPTY_REJECTION_TREND.subtitle,
    granularity: str(payload.granularity) || EMPTY_REJECTION_TREND.granularity,
    totals: parseTotals(payload.totals),
    chart,
    yAxis,
  };
}

export type RejectionTrendYAxisConfig = {
  domain: [number, number];
  ticks: number[];
  allowDecimals: boolean;
};

/** Y-axis ticks — fractional steps when suggestedMax is 1 so low counts render correctly. */
export function rejectionTrendYAxisConfig(suggestedMax: number): RejectionTrendYAxisConfig {
  const max = Math.max(1, suggestedMax);
  if (max === 1) {
    return {
      domain: [0, 1],
      ticks: [0, 0.25, 0.5, 0.75, 1],
      allowDecimals: true,
    };
  }

  const ticks: number[] = [];
  for (let i = 0; i <= max; i += 1) ticks.push(i);
  return { domain: [0, max], ticks, allowDecimals: false };
}

export function isRejectionTrendEmpty(widget: RejectionTrendWidget): boolean {
  return widget.chart.length === 0;
}

export async function fetchRejectionTrend(
  filters: AdminDashboardFilters = {}
): Promise<RejectionTrendWidget> {
  const params = adminDashboardFiltersToParams(filters);
  const { data } = await api.get<unknown>("/admin/dashboard/rejection-trend", { params });
  return parseRejectionTrendResponse(data);
}
