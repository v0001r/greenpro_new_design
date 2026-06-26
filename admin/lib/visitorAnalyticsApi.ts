import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type VisitorAnalyticsSeries = {
  key: string;
  label: string;
  color: string;
};

export type VisitorAnalyticsChartPoint = {
  label: string;
  pageViews: number;
  visitors: number;
  signUps: number;
};

export type VisitorAnalyticsWidget = {
  title: string;
  subtitle: string;
  series: VisitorAnalyticsSeries[];
  chart: VisitorAnalyticsChartPoint[];
  yAxis: {
    min: number;
    suggestedMax: number;
  };
  methodology?: string;
};

export const VISITOR_SERIES_ORDER = ["visitors", "pageViews", "signUps"] as const;

const DEFAULT_SERIES: VisitorAnalyticsSeries[] = [
  { key: "visitors", label: "Visitors", color: "#27AE60" },
  { key: "pageViews", label: "Page Views", color: "#3498DB" },
  { key: "signUps", label: "Sign-ups", color: "#9B59B6" },
];

const DEFAULT_SERIES_COLORS: Record<string, string> = {
  pageViews: "#3498DB",
  visitors: "#27AE60",
  signUps: "#9B59B6",
  signups: "#9B59B6",
};

export const EMPTY_VISITOR_ANALYTICS: VisitorAnalyticsWidget = {
  title: "Visitor Analytics",
  subtitle: "Platform traffic and engagement",
  series: DEFAULT_SERIES,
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

function normalizeSeriesKey(raw: unknown): string {
  const key = str(raw);
  if (key === "signups" || key === "sign_ups") return "signUps";
  if (key === "page_views") return "pageViews";
  return key;
}

function sortSeries(series: VisitorAnalyticsSeries[]): VisitorAnalyticsSeries[] {
  const order = VISITOR_SERIES_ORDER as readonly string[];
  return [...series].sort((a, b) => {
    const ai = order.indexOf(a.key);
    const bi = order.indexOf(b.key);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
}

function parseSeries(raw: unknown): VisitorAnalyticsSeries[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_SERIES;

  return sortSeries(
    raw
      .map((item, idx) => {
        const r = record(item);
        const key = normalizeSeriesKey(r.key) || DEFAULT_SERIES[idx]?.key || `series_${idx + 1}`;
        const fallback = DEFAULT_SERIES.find((s) => s.key === key);
        return {
          key,
          label: str(r.label ?? r.name) || fallback?.label || key,
          color: str(r.color) || DEFAULT_SERIES_COLORS[key] || fallback?.color || "#3498DB",
        };
      })
      .filter((x) => x.key.length > 0)
  );
}

function parseChartPoints(raw: unknown): VisitorAnalyticsChartPoint[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => {
      const r = record(item);
      const label = str(r.label ?? r.month);
      if (!label) return null;
      return {
        label,
        pageViews: num(r.pageViews ?? r.page_views ?? r.pageviews),
        visitors: num(r.visitors ?? r.visitor),
        signUps: num(r.signUps ?? r.signups ?? r.sign_ups ?? r.signUp),
      };
    })
    .filter((x): x is VisitorAnalyticsChartPoint => !!x);
}

function parseYAxis(
  raw: unknown,
  chart: VisitorAnalyticsChartPoint[],
  series: VisitorAnalyticsSeries[]
): VisitorAnalyticsWidget["yAxis"] {
  const o = record(raw);
  const min = num(o.min);
  const fromApi = num(o.suggestedMax ?? o.max);
  const peak = chart.reduce((max, row) => {
    const rowPeak = series.reduce((rowMax, s) => {
      const value = num(row[s.key as keyof VisitorAnalyticsChartPoint]);
      return Math.max(rowMax, value);
    }, 0);
    return Math.max(max, rowPeak);
  }, 0);
  const suggestedMax = Math.max(1, fromApi || peak);
  return { min, suggestedMax };
}

/** Normalize overview or standalone visitor-analytics payloads. */
export function parseVisitorAnalyticsResponse(raw: unknown): VisitorAnalyticsWidget {
  const root = record(raw);
  const data = record(root.data ?? root);
  const payload = record(data.visitorAnalytics ?? data);
  const methodologyRaw = payload.methodology ?? data.methodology;

  const series = parseSeries(payload.series);
  const chart = parseChartPoints(payload.chart ?? payload.trend ?? payload.monthly);
  const yAxis = parseYAxis(payload.yAxis, chart, series);

  return {
    title: str(payload.title) || EMPTY_VISITOR_ANALYTICS.title,
    subtitle: str(payload.subtitle) || EMPTY_VISITOR_ANALYTICS.subtitle,
    series,
    chart,
    yAxis,
    methodology: str(methodologyRaw) || undefined,
  };
}

export type VisitorAnalyticsYAxisConfig = {
  domain: [number, number];
  ticks: number[];
};

function niceAxisMax(raw: number): number {
  const value = Math.max(1, raw);
  if (value <= 10) return value;
  const step = Math.pow(10, Math.floor(Math.log10(value / 4)));
  return Math.ceil(value / (step * 4)) * (step * 4);
}

/** Evenly spaced Y-axis ticks from 0 → suggestedMax (matches hub 0 / 5k / 10k / … layout). */
export function visitorAnalyticsYAxisConfig(suggestedMax: number): VisitorAnalyticsYAxisConfig {
  const max = niceAxisMax(suggestedMax);

  if (max <= 10) {
    return {
      domain: [0, max],
      ticks: Array.from({ length: max + 1 }, (_, i) => i),
    };
  }

  const tickCount = 5;
  const step = max / (tickCount - 1);
  const ticks = Array.from({ length: tickCount }, (_, i) => Math.round(i * step));
  return { domain: [0, max], ticks: [...new Set(ticks)].sort((a, b) => a - b) };
}

export function formatVisitorAnalyticsAxis(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(n));
}

export function formatVisitorAnalyticsTooltip(value: number): string {
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function isVisitorAnalyticsEmpty(widget: VisitorAnalyticsWidget): boolean {
  return widget.chart.length === 0;
}

export async function fetchVisitorAnalytics(
  filters: AdminDashboardFilters = {}
): Promise<VisitorAnalyticsWidget> {
  const params = adminDashboardFiltersToParams(filters);
  const { data } = await api.get<unknown>("/admin/dashboard/visitor-analytics", { params });
  return parseVisitorAnalyticsResponse(data);
}
