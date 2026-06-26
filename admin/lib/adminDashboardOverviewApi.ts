import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import {
  DASHBOARD_KPI_PERMISSION_MESSAGE,
  parseDashboardKpiCardsObject,
  type DashboardKpiCards,
} from "@/lib/adminDashboardKpiCardsApi";
import type {
  CategoryCertifiedRow,
  DashboardChartSlice,
  DashboardStatsTrendCharts,
  ProductStatusCounts,
  StatusBreakdownTotals,
  UrnPipelineStep,
} from "@/lib/adminDashboardStats";
import {
  buildCertificationFunnelWidget,
  parseUrnPipelinePayload,
  resolveCertificationFunnelRaw,
  type CertificationFunnelWidget,
} from "@/lib/certificationFunnel";
import {
  parseCertificationTimingResponse,
  type CertificationTiming,
} from "@/lib/certificationTimingApi";
import {
  EMPTY_REJECTION_TREND,
  parseRejectionTrendResponse,
  type RejectionTrendWidget,
} from "@/lib/rejectionTrendApi";
import {
  EMPTY_SUSTAINABILITY_CONTRIBUTIONS,
  parseSustainabilityContributionsResponse,
  type SustainabilityContributionsWidget,
} from "@/lib/sustainabilityContributionsApi";
import {
  EMPTY_VISITOR_ANALYTICS,
  parseVisitorAnalyticsResponse,
  type VisitorAnalyticsWidget,
} from "@/lib/visitorAnalyticsApi";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type DashboardPaymentStatusKey = "paid" | "pending";

export type DashboardPaymentStatusItem = {
  key: DashboardPaymentStatusKey;
  label: "Paid" | "Pending";
  count: number;
  percent: number;
};

export type DashboardPaymentStatus = {
  total: number;
  items: DashboardPaymentStatusItem[];
  chart: DashboardPaymentStatusItem[];
};

export type DashboardOverviewRecentPayment = {
  transactionId: string;
  companyName: string;
  urnNo: string;
  paymentTypeLabel: string;
  paymentModeLabel: string | null;
  amount: number;
  currency: "INR";
  date: string;
  status: DashboardPaymentStatusKey;
  statusLabel: "Paid" | "Pending";
};

export type DashboardOverviewRecentApplication = {
  eoiNo: string;
  productName: string;
  manufacturerName: string;
  categoryName: string;
  date: string;
  statusLabel: string;
};

export type DashboardOverviewAlertSeverity = "info" | "warning" | "danger" | "success";

export type DashboardOverviewAlert = {
  key: string;
  label: string;
  count: number;
  severity: DashboardOverviewAlertSeverity;
};

export type DashboardOverviewProductCharts = {
  urnPipeline: UrnPipelineStep[];
  certificationFunnel: CertificationFunnelWidget;
  categoryCertified: CategoryCertifiedRow[];
  statusCounts: ProductStatusCounts;
  statusBreakdown: {
    totals: StatusBreakdownTotals;
    chart: DashboardChartSlice[];
  };
};

export type DashboardOverview = {
  appliedFilters: Record<string, unknown>;
  kpiCards: DashboardKpiCards;
  certificationTiming: CertificationTiming;
  sustainabilityContributions: SustainabilityContributionsWidget;
  visitorAnalytics: VisitorAnalyticsWidget;
  paymentStatus: DashboardPaymentStatus;
  recentPayments: DashboardOverviewRecentPayment[];
  recentApplications: DashboardOverviewRecentApplication[];
  alerts: DashboardOverviewAlert[];
  charts: {
    products: DashboardOverviewProductCharts;
    trends: DashboardStatsTrendCharts;
    rejectionTrend: RejectionTrendWidget;
  };
};

export type DashboardOverviewParams = AdminDashboardFilters;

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

function normalizePaymentKey(raw: unknown): DashboardPaymentStatusKey | null {
  const key = str(raw).toLowerCase();
  if (key === "paid") return "paid";
  if (key === "pending") return "pending";
  return null;
}

function parsePaymentStatusItem(raw: unknown): DashboardPaymentStatusItem | null {
  const r = record(raw);
  const key = normalizePaymentKey(r.key);
  if (!key) return null;
  const label = key === "paid" ? "Paid" : "Pending";
  return {
    key,
    label,
    count: num(r.count),
    percent: num(r.percent),
  };
}

function parsePaymentStatus(raw: unknown): DashboardPaymentStatus {
  const o = record(raw);
  const items = (Array.isArray(o.items) ? o.items : [])
    .map(parsePaymentStatusItem)
    .filter((x): x is DashboardPaymentStatusItem => !!x)
    .slice(0, 2);

  const chartSource = Array.isArray(o.chart) ? o.chart : items;
  const chart = chartSource
    .map(parsePaymentStatusItem)
    .filter((x): x is DashboardPaymentStatusItem => !!x)
    .slice(0, 2);

  const resolvedItems = items.length ? items : chart;

  return {
    total: num(o.total),
    items: resolvedItems,
    chart: chart.length ? chart : resolvedItems,
  };
}

function parseRecentPayment(raw: unknown): DashboardOverviewRecentPayment | null {
  const r = record(raw);
  const status = normalizePaymentKey(r.status);
  if (!status) return null;
  const statusLabel = status === "paid" ? "Paid" : "Pending";
  const transactionId = str(r.transactionId ?? r.txnId ?? r.id);
  if (!transactionId && !str(r.companyName)) return null;

  return {
    transactionId: transactionId || "—",
    companyName: str(r.companyName ?? r.manufacturer ?? r.vendor) || "—",
    urnNo: str(r.urnNo ?? r.urnNumber ?? r.urn) || "—",
    paymentTypeLabel: str(r.paymentTypeLabel ?? r.type) || "—",
    paymentModeLabel: str(r.paymentModeLabel ?? r.method) || null,
    amount: num(r.amount),
    currency: "INR",
    date: str(r.date ?? r.createdOn) || "—",
    status,
    statusLabel,
  };
}

function parseRecentApplication(raw: unknown): DashboardOverviewRecentApplication | null {
  const r = record(raw);
  const eoiNo = str(r.eoiNo ?? r.eoiNumber);
  const productName = str(r.productName ?? r.product);
  if (!eoiNo && !productName) return null;
  return {
    eoiNo: eoiNo || "—",
    productName: productName || "—",
    manufacturerName: str(r.manufacturerName ?? r.manufacturer) || "—",
    categoryName: str(r.categoryName ?? r.category) || "—",
    date: str(r.date) || "—",
    statusLabel: str(r.statusLabel ?? r.status) || "Pending",
  };
}

function parseAlertSeverity(raw: unknown): DashboardOverviewAlertSeverity {
  const s = str(raw).toLowerCase();
  if (s === "warning") return "warning";
  if (s === "danger") return "danger";
  if (s === "success") return "success";
  return "info";
}

function parseAlert(raw: unknown): DashboardOverviewAlert | null {
  const r = record(raw);
  const key = str(r.key ?? r.id);
  const label = str(r.label ?? r.title);
  if (!key && !label) return null;
  return {
    key: key || label,
    label: label || key,
    count: num(r.count),
    severity: parseAlertSeverity(r.severity),
  };
}

function parseChartSlices(raw: unknown): DashboardChartSlice[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const r = record(item);
    const key = str(r.key) || `slice_${idx + 1}`;
    return { key, label: str(r.label) || key, count: num(r.count) };
  });
}

function parseUrnPipeline(raw: unknown): UrnPipelineStep[] {
  return parseUrnPipelinePayload(raw).steps;
}

function parseCategoryCertified(raw: unknown): CategoryCertifiedRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const r = record(item);
      const name = str(r.name);
      if (!name) return null;
      return {
        name,
        certifiedProducts: num(r.certifiedProducts ?? r.certified),
        products: num(r.products),
      };
    })
    .filter((x): x is CategoryCertifiedRow => !!x);
}

function parseStatusCounts(raw: unknown): ProductStatusCounts {
  const o = record(raw);
  return {
    pending: num(o.pending),
    approved: num(o.approved),
    certified: num(o.certified),
    rejected: num(o.rejected),
    expired: num(o.expired),
    total: num(o.total),
  };
}

function parseStatusTotals(raw: unknown): StatusBreakdownTotals {
  const o = record(raw);
  return {
    certified: num(o.certified),
    uncertified: num(o.uncertified),
    expired: num(o.expired),
    renewed: num(o.renewed),
    rejected: num(o.rejected),
    total: num(o.total),
  };
}

function parseTrendCharts(trendsRaw: Record<string, unknown>): DashboardStatsTrendCharts {
  const monthlySubmissions = Array.isArray(trendsRaw.monthlySubmissions)
    ? trendsRaw.monthlySubmissions.map((row) => {
        const r = record(row);
        return { month: str(r.month), count: num(r.count) };
      })
    : [];

  const monthlyCertified = Array.isArray(trendsRaw.monthlyCertified)
    ? trendsRaw.monthlyCertified.map((row) => {
        const r = record(row);
        return {
          month: str(r.month),
          certified: num(r.certified),
          uncertified: num(r.uncertified),
        };
      })
    : [];

  const onlineOffline = Array.isArray(trendsRaw.onlineOffline)
    ? trendsRaw.onlineOffline.map((row) => {
        const r = record(row);
        return {
          month: str(r.month),
          online: num(r.online),
          offline: num(r.offline),
        };
      })
    : [];

  return { monthlySubmissions, monthlyCertified, onlineOffline };
}

const EMPTY_PRODUCT_CHARTS: DashboardOverviewProductCharts = {
  urnPipeline: [],
  certificationFunnel: { stages: [], metrics: { conversion: 0, avgDays: null } },
  categoryCertified: [],
  statusCounts: {
    pending: 0,
    approved: 0,
    certified: 0,
    rejected: 0,
    expired: 0,
    total: 0,
  },
  statusBreakdown: {
    totals: {
      certified: 0,
      uncertified: 0,
      expired: 0,
      renewed: 0,
      rejected: 0,
      total: 0,
    },
    chart: [],
  },
};

export function parseDashboardOverviewResponse(raw: unknown): DashboardOverview {
  const root = record(raw);
  const data = record(root.data ?? root);

  const chartsRaw = record(data.charts);
  const productsRaw = record(chartsRaw.products);
  const trendsRaw = record(chartsRaw.trends);
  const statusBreakdownRaw = record(productsRaw.statusBreakdown);

  const rejectionTrendRaw =
    chartsRaw.rejectionTrend ?? data.rejectionTrend ?? chartsRaw.rejection_trend;
  const visitorAnalyticsRaw =
    data.visitorAnalytics ?? chartsRaw.visitorAnalytics ?? data.visitor_analytics;

  const recentPayments = (Array.isArray(data.recentPayments) ? data.recentPayments : [])
    .map(parseRecentPayment)
    .filter((x): x is DashboardOverviewRecentPayment => !!x);

  const recentApplications = (Array.isArray(data.recentApplications) ? data.recentApplications : [])
    .map(parseRecentApplication)
    .filter((x): x is DashboardOverviewRecentApplication => !!x);

  const alerts = (Array.isArray(data.alerts) ? data.alerts : [])
    .map(parseAlert)
    .filter((x): x is DashboardOverviewAlert => !!x);

  const kpiCards = parseDashboardKpiCardsObject(data.kpiCards ?? data.cards);
  const statusCounts = parseStatusCounts(productsRaw.statusCounts);
  const urnPipelinePayload = parseUrnPipelinePayload(productsRaw.urnPipeline);
  const urnPipeline = urnPipelinePayload.steps;
  const funnelRaw = resolveCertificationFunnelRaw(data, chartsRaw, productsRaw);
  const certificationFunnel = buildCertificationFunnelWidget(funnelRaw, [], {
    successRatePercent: kpiCards.certificationSuccessRate.value,
    kpiCards,
    statusCounts,
    extraMetrics: {
      ...urnPipelinePayload.metrics,
      ...record(productsRaw.funnelMetrics),
      ...record(productsRaw.metrics),
      ...record(chartsRaw.funnelMetrics),
      ...record(data.funnelMetrics),
    },
  });
  const certificationTiming = parseCertificationTimingResponse(data.certificationTiming ?? data);

  if (
    certificationFunnel.metrics.avgDays == null &&
    certificationTiming.avgTimeToCertification.avgDays != null
  ) {
    certificationFunnel.metrics.avgDays = certificationTiming.avgTimeToCertification.avgDays;
  }

  return {
    appliedFilters: record(data.appliedFilters),
    kpiCards,
    certificationTiming,
    sustainabilityContributions: parseSustainabilityContributionsResponse(
      data.sustainabilityContributions ?? data
    ),
    visitorAnalytics: visitorAnalyticsRaw
      ? parseVisitorAnalyticsResponse(visitorAnalyticsRaw)
      : EMPTY_VISITOR_ANALYTICS,
    paymentStatus: parsePaymentStatus(data.paymentStatus),
    recentPayments,
    recentApplications,
    alerts,
    charts: {
      products: {
        urnPipeline,
        certificationFunnel,
        categoryCertified: parseCategoryCertified(productsRaw.categoryCertified),
        statusCounts: parseStatusCounts(productsRaw.statusCounts),
        statusBreakdown: {
          totals: parseStatusTotals(statusBreakdownRaw.totals),
          chart: parseChartSlices(statusBreakdownRaw.chart),
        },
      },
      trends: parseTrendCharts(trendsRaw),
      rejectionTrend: rejectionTrendRaw
        ? parseRejectionTrendResponse(rejectionTrendRaw)
        : EMPTY_REJECTION_TREND,
    },
  };
}

export function formatDashboardOverviewAmount(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function buildDashboardOverviewParams(
  params?: DashboardOverviewParams
): Record<string, string | number> {
  return adminDashboardFiltersToParams(params ?? {});
}

export async function fetchDashboardOverview(
  params?: DashboardOverviewParams
): Promise<DashboardOverview> {
  const { data } = await api.get<unknown>("/admin/dashboard/overview", {
    params: buildDashboardOverviewParams(params),
  });
  return parseDashboardOverviewResponse(data);
}

export function dashboardOverviewErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response?.status === 403) return DASHBOARD_KPI_PERMISSION_MESSAGE;
    const body = err.response?.data;
    if (body && typeof body === "object" && "message" in body) {
      const msg = str((body as { message?: unknown }).message);
      if (msg) return msg;
    }
    if (err.response?.status === 500) {
      return "Failed to load dashboard overview. Please try again.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return "Failed to load dashboard overview.";
}

export function isDashboardOverviewPermissionError(err: unknown): boolean {
  return isAxiosError(err) && err.response?.status === 403;
}
