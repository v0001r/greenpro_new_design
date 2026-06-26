import api from "@/utils/api";

export type VendorDashboardKpiKey =
  | "totalProducts"
  | "pendingApprovals"
  | "eoisSubmitted"
  | "urnsGenerated"
  | "certifiedProducts"
  | "paymentsDue";

export type VendorDashboardKpiCard = {
  key: VendorDashboardKpiKey | string;
  label: string;
  value: number;
  trendPercent: number | null;
  trendDirection: "up" | "down" | "flat";
  format: "number" | "currency";
  currency: string;
  subLabel?: string;
};

export type VendorRegistrationCertificationPoint = {
  label: string;
  registrations: number;
  certifications: number;
};

export type VendorProductStatusSlice = {
  key: string;
  label: string;
  count: number;
  color: string;
};

export type VendorCategoryBarRow = {
  label: string;
  count: number;
};

export type VendorRecentEoiRow = {
  eoiNo: string;
  productName: string;
  categoryName: string;
  date: string;
  statusLabel: string;
  urn?: string;
  viewHref?: string;
};

export type VendorRecentActivityRow = {
  key: string;
  text: string;
  relativeTime: string;
  type: "success" | "info" | "warning" | "danger";
};

export type VendorDashboardOverview = {
  kpiCards: VendorDashboardKpiCard[];
  registrationCertificationTrend: {
    title: string;
    subtitle: string;
    chart: VendorRegistrationCertificationPoint[];
    yAxis: { min: number; suggestedMax: number };
  };
  productStatus: {
    title: string;
    subtitle: string;
    items: VendorProductStatusSlice[];
  };
  productsByCategory: {
    title: string;
    subtitle: string;
    items: VendorCategoryBarRow[];
  };
  recentEois: {
    title: string;
    subtitle: string;
    viewAllHref: string;
    items: VendorRecentEoiRow[];
  };
  recentActivity: {
    title: string;
    subtitle: string;
    items: VendorRecentActivityRow[];
  };
};

const KPI_ORDER: VendorDashboardKpiKey[] = [
  "totalProducts",
  "pendingApprovals",
  "eoisSubmitted",
  "urnsGenerated",
  "certifiedProducts",
  "paymentsDue",
];

const DEFAULT_STATUS_COLORS: Record<string, string> = {
  certified: "#16A34A",
  pending: "#2563EB",
  underReview: "#F59E0B",
  rejected: "#EF4444",
};

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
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

function normalizeTrendDirection(raw: unknown): VendorDashboardKpiCard["trendDirection"] {
  const value = str(raw).toLowerCase();
  if (value === "up" || value === "positive") return "up";
  if (value === "down" || value === "negative") return "down";
  return "flat";
}

function normalizeActivityType(raw: unknown): VendorRecentActivityRow["type"] {
  const value = str(raw).toLowerCase();
  if (value === "success") return "success";
  if (value === "warning") return "warning";
  if (value === "danger" || value === "error") return "danger";
  return "info";
}

/** Format ISO / date strings as hub-style relative labels ("2 hours ago"). */
export function formatVendorActivityRelativeTime(input?: string): string {
  const raw = str(input);
  if (!raw) return "—";

  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;

  const diffMs = Date.now() - dt.getTime();
  if (diffMs < 0) {
    return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  const sec = Math.floor(diffMs / 1000);
  const min = Math.floor(sec / 60);
  const hrs = Math.floor(min / 60);
  const days = Math.floor(hrs / 24);

  if (sec < 60) return "Just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function resolveActivityRelativeTime(r: Record<string, unknown>): string {
  const preformatted = str(
    r.relativeTime ??
      r.relative_time ??
      r.timeAgo ??
      r.time_ago ??
      r.timeLabel ??
      r.time_label
  );
  if (preformatted) return preformatted;

  const timestampRaw =
    r.createdAt ??
    r.created_at ??
    r.timestamp ??
    r.date ??
    r.occurredAt ??
    r.occurred_at ??
    r.updatedAt ??
    r.updated_at;

  if (typeof timestampRaw === "number" && Number.isFinite(timestampRaw)) {
    return formatVendorActivityRelativeTime(new Date(timestampRaw).toISOString());
  }

  return formatVendorActivityRelativeTime(str(timestampRaw));
}

function parseKpiCards(raw: unknown): VendorDashboardKpiCard[] {
  const list = Array.isArray(raw) ? raw : [];
  const parsed = list
    .map((item) => {
      const r = record(item);
      const key = str(r.key) || str(r.id);
      const label = str(r.label ?? r.title);
      if (!key && !label) return null;
      const trendPercentRaw = r.trendPercent ?? r.trend_percent ?? r.trend;
      const trendPercent =
        trendPercentRaw == null || trendPercentRaw === ""
          ? null
          : num(trendPercentRaw);
      return {
        key: key || label,
        label: label || key,
        value: num(r.value ?? r.count),
        trendPercent,
        trendDirection: normalizeTrendDirection(r.trendDirection ?? r.trend_direction),
        format: str(r.format).toLowerCase() === "currency" ? "currency" : "number",
        currency: str(r.currency) || "INR",
        subLabel: str(r.subLabel ?? r.sub_label) || undefined,
      } satisfies VendorDashboardKpiCard;
    })
    .filter((x): x is VendorDashboardKpiCard => !!x);

  return parsed.sort((a, b) => {
    const ai = KPI_ORDER.indexOf(a.key as VendorDashboardKpiKey);
    const bi = KPI_ORDER.indexOf(b.key as VendorDashboardKpiKey);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
}

function parseTrendChart(raw: unknown): VendorRegistrationCertificationPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const r = record(item);
      const label = str(r.label ?? r.month);
      if (!label) return null;
      return {
        label,
        registrations: num(r.registrations ?? r.registration ?? r.registered),
        certifications: num(r.certifications ?? r.certification ?? r.certified),
      };
    })
    .filter((x): x is VendorRegistrationCertificationPoint => !!x);
}

function parseStatusItems(raw: unknown): VendorProductStatusSlice[] {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((item, idx) => {
      const r = record(item);
      const key = str(r.key) || `status_${idx + 1}`;
      const label = str(r.label ?? r.name) || key;
      return {
        key,
        label,
        count: num(r.count ?? r.value),
        color: str(r.color) || DEFAULT_STATUS_COLORS[key] || "#16A34A",
      };
    })
    .filter((x) => x.label.length > 0);
}

function parseCategoryItems(raw: unknown): VendorCategoryBarRow[] {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((item) => {
      const r = record(item);
      const label = str(r.label ?? r.name ?? r.category);
      if (!label) return null;
      return { label, count: num(r.count ?? r.products ?? r.value) };
    })
    .filter((x): x is VendorCategoryBarRow => !!x)
    .slice(0, 6);
}

function parseRecentEois(raw: unknown): VendorRecentEoiRow[] {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((item) => {
      const r = record(item);
      const eoiNo = str(r.eoiNo ?? r.eoi_no ?? r.eoi);
      const productName = str(r.productName ?? r.product_name ?? r.product);
      if (!eoiNo && !productName) return null;
      const urn = str(r.urn ?? r.urnNo ?? r.urn_no ?? r.urnNumber ?? r.urn_number) || undefined;
      return {
        eoiNo: eoiNo || "—",
        productName: productName || "—",
        categoryName: str(r.categoryName ?? r.category_name ?? r.category) || "—",
        date: str(r.date ?? r.submittedOn ?? r.createdOn) || "—",
        statusLabel: str(r.statusLabel ?? r.status_label ?? r.status) || "Pending",
        urn,
        viewHref: str(r.viewHref ?? r.view_href ?? r.href) || undefined,
      };
    })
    .filter((x): x is VendorRecentEoiRow => !!x);
}

function parseRecentActivity(raw: unknown): VendorRecentActivityRow[] {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((item, idx) => {
      const r = record(item);
      const text = str(r.text ?? r.message ?? r.description ?? r.activity ?? r.title);
      if (!text) return null;
      return {
        key: str(r.key ?? r.id) || `activity_${idx + 1}`,
        text,
        relativeTime: resolveActivityRelativeTime(r),
        type: normalizeActivityType(r.type ?? r.severity),
      };
    })
    .filter((x): x is VendorRecentActivityRow => !!x);
}

function computeTrendYAxis(chart: VendorRegistrationCertificationPoint[]): { min: number; suggestedMax: number } {
  const peak = chart.reduce(
    (max, row) => Math.max(max, row.registrations, row.certifications),
    0
  );
  const raw = Math.max(6, peak);
  const step = Math.ceil(raw / 4);
  const suggestedMax = step * 4;
  return { min: 0, suggestedMax };
}

export function parseVendorDashboardOverviewResponse(raw: unknown): VendorDashboardOverview {
  const root = record(raw);
  const data = record(root.data ?? root);

  const trendBlock = record(data.registrationCertificationTrend ?? data.registration_certification_trend);
  const trendChart = parseTrendChart(trendBlock.chart ?? trendBlock.items ?? trendBlock.monthly);

  const productStatusBlock = record(data.productStatus ?? data.product_status);
  const categoryBlock = record(data.productsByCategory ?? data.products_by_category);
  const recentEoisBlock = record(data.recentEois ?? data.recent_eois);
  const recentActivityBlock = record(data.recentActivity ?? data.recent_activity);

  const yAxisRaw = record(trendBlock.yAxis ?? trendBlock.y_axis);
  const yAxisFromApi = num(yAxisRaw.suggestedMax ?? yAxisRaw.max);
  const yAxis = yAxisFromApi > 0 ? { min: 0, suggestedMax: yAxisFromApi } : computeTrendYAxis(trendChart);

  return {
    kpiCards: parseKpiCards(data.kpiCards ?? data.kpi_cards ?? data.cards),
    registrationCertificationTrend: {
      title: str(trendBlock.title) || "Registration & Certification Trend",
      subtitle: str(trendBlock.subtitle) || "Monthly overview for current year",
      chart: trendChart,
      yAxis,
    },
    productStatus: {
      title: str(productStatusBlock.title) || "Product Status",
      subtitle: str(productStatusBlock.subtitle) || "Distribution overview",
      items: parseStatusItems(productStatusBlock.items ?? productStatusBlock.chart ?? productStatusBlock.slices),
    },
    productsByCategory: {
      title: str(categoryBlock.title) || "Products by Category",
      subtitle: str(categoryBlock.subtitle) || "Top product categories",
      items: parseCategoryItems(categoryBlock.items ?? categoryBlock.chart ?? categoryBlock.categories),
    },
    recentEois: {
      title: str(recentEoisBlock.title) || "Recent EOIs",
      subtitle: str(recentEoisBlock.subtitle) || "Latest expression of interest submissions",
      viewAllHref: str(recentEoisBlock.viewAllHref ?? recentEoisBlock.view_all_href) || "/eoi-list",
      items: parseRecentEois(recentEoisBlock.items ?? recentEoisBlock.rows),
    },
    recentActivity: {
      title: str(recentActivityBlock.title) || "Recent Activity",
      subtitle: str(recentActivityBlock.subtitle) || "Last 7 days",
      items: parseRecentActivity(recentActivityBlock.items ?? recentActivityBlock.rows),
    },
  };
}

export function formatVendorKpiValue(card: VendorDashboardKpiCard): string {
  if (card.format === "currency") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: card.currency || "INR",
      maximumFractionDigits: 0,
    }).format(card.value);
  }
  return card.value.toLocaleString("en-IN");
}

export function formatVendorKpiFooter(card: VendorDashboardKpiCard): {
  text: string;
  positive: boolean;
} | null {
  if (card.subLabel) {
    const positive = card.key !== "paymentsDue" && card.trendDirection === "up";
    return { text: card.subLabel, positive };
  }
  if (card.trendPercent == null || card.trendPercent === 0) return null;
  const positive = card.trendDirection === "up";
  const prefix = card.trendPercent > 0 ? "+" : "";
  return { text: `${prefix}${card.trendPercent}%`, positive };
}

export async function fetchVendorDashboardOverview(): Promise<VendorDashboardOverview> {
  const res = (await api.get("/api/vendor/dashboard/overview")) as ApiBody & unknown;

  if (res && typeof res === "object" && res.success === false) {
    throw new Error(res.message || "Failed to load dashboard overview");
  }

  const raw = res && typeof res === "object" && "data" in res ? res.data : res;
  return parseVendorDashboardOverviewResponse(raw);
}
