import { isAxiosError } from "axios";
import { api } from "@/lib/api";

export type DashboardKpiSubMetrics = Record<string, number>;

export interface DashboardKpiCard {
  key: string;
  label: string;
  value: number;
  subMetrics: DashboardKpiSubMetrics;
}

export interface DashboardKpiCards {
  activeManufacturers: DashboardKpiCard;
  certifiedProducts: DashboardKpiCard;
  pendingApplications: DashboardKpiCard;
  transactions: DashboardKpiCard;
  certificationSuccessRate: DashboardKpiCard;
  totalRevenue: DashboardKpiCard & { currency: "INR" };
  pendingRenewals: DashboardKpiCard;
  expiredCertifications: DashboardKpiCard;
}

export interface DashboardKpiResponse {
  appliedFilters: Record<string, unknown>;
  cards: DashboardKpiCards;
}

export const DASHBOARD_KPI_CARD_ORDER: (keyof DashboardKpiCards)[] = [
  "activeManufacturers",
  "certifiedProducts",
  "pendingApplications",
  "transactions",
  "certificationSuccessRate",
  "totalRevenue",
  "pendingRenewals",
  "expiredCertifications",
];

export const DASHBOARD_KPI_PERMISSION_MESSAGE =
  "You don't have permission to view dashboard stats";

export const DASHBOARD_KPI_CARD_LINKS: Partial<Record<keyof DashboardKpiCards, string>> = {
  activeManufacturers: "/dashboard/vendors/verified",
  certifiedProducts: "/dashboard/products/certified",
  pendingApplications: "/dashboard/products/requests",
  transactions: "/dashboard/payment-history",
  certificationSuccessRate: "/dashboard/products/certified",
  totalRevenue: "/dashboard/payment-history",
  pendingRenewals: "/dashboard/products/renew",
  expiredCertifications: "/dashboard/products/expired",
};

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function record(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseSubMetrics(raw: unknown): DashboardKpiSubMetrics {
  const r = record(raw);
  const out: DashboardKpiSubMetrics = {};
  for (const [key, value] of Object.entries(r)) {
    out[key] = num(value);
  }
  return out;
}

function parseCard(raw: unknown, fallbackKey: string): DashboardKpiCard {
  const r = record(raw);
  return {
    key: String(r.key ?? fallbackKey),
    label: String(r.label ?? fallbackKey),
    value: num(r.value),
    subMetrics: parseSubMetrics(r.subMetrics),
  };
}

const EMPTY_CARD = (key: string, label: string): DashboardKpiCard => ({
  key,
  label,
  value: 0,
  subMetrics: {},
});

export function parseDashboardKpiCardsObject(cardsRaw: unknown): DashboardKpiCards {
  const raw = record(cardsRaw);
  const cards: DashboardKpiCards = {
    activeManufacturers: parseCard(raw.activeManufacturers, "activeManufacturers"),
    certifiedProducts: parseCard(raw.certifiedProducts, "certifiedProducts"),
    pendingApplications: parseCard(raw.pendingApplications, "pendingApplications"),
    transactions: parseCard(raw.transactions, "transactions"),
    certificationSuccessRate: parseCard(raw.certificationSuccessRate, "certificationSuccessRate"),
    totalRevenue: {
      ...parseCard(raw.totalRevenue, "totalRevenue"),
      currency: "INR",
    },
    pendingRenewals: parseCard(raw.pendingRenewals, "pendingRenewals"),
    expiredCertifications: parseCard(raw.expiredCertifications, "expiredCertifications"),
  };
  return cards;
}

export function parseDashboardKpiCardsResponse(raw: unknown): DashboardKpiResponse {
  const root = record(raw);
  const data = record(root.data ?? root);
  const cardsRaw = record(data.cards ?? data.kpiCards);

  return {
    appliedFilters: record(data.appliedFilters),
    cards: parseDashboardKpiCardsObject(cardsRaw),
  };
}

export function formatDashboardKpiSubText(
  key: keyof DashboardKpiCards,
  sub: DashboardKpiSubMetrics
): string {
  switch (key) {
    case "activeManufacturers":
      return `${sub.registered ?? 0} registered · ${sub.verified ?? 0} verified`;
    case "certifiedProducts":
      return `${sub.totalRecords ?? 0} total records · ${sub.expired ?? 0} expired`;
    case "pendingApplications":
      return `${sub.eois ?? 0} EOIs · ${sub.productRequests ?? 0} product requests`;
    case "transactions":
      return `${sub.paid ?? 0} paid · ${sub.pending ?? 0} pending`;
    case "certificationSuccessRate":
      return `${sub.certified ?? 0} certified of ${sub.decided ?? 0} decided`;
    case "totalRevenue":
      return `${sub.completedPayments ?? 0} completed payments`;
    case "pendingRenewals":
      return `${sub.renewalQueueItems ?? 0} renewal queue items`;
    case "expiredCertifications":
      return "Requires immediate renewal action";
    default:
      return "";
  }
}

export function formatDashboardKpiMainValue(
  key: keyof DashboardKpiCards,
  card: DashboardKpiCards[keyof DashboardKpiCards]
): string {
  if (key === "certificationSuccessRate") return `${card.value}%`;
  if (key === "totalRevenue") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(card.value);
  }
  return String(card.value);
}

export type DashboardKpiCardsParams = {
  categoryId?: string;
  region?: string;
};

export function buildDashboardKpiCardsParams(
  params?: DashboardKpiCardsParams
): Record<string, string> {
  const out: Record<string, string> = {};
  if (params?.categoryId?.trim()) out.categoryId = params.categoryId.trim();
  if (params?.region?.trim()) out.region = params.region.trim();
  return out;
}

export async function fetchDashboardKpiCards(
  params?: DashboardKpiCardsParams
): Promise<DashboardKpiResponse> {
  const { data } = await api.get<unknown>("/admin/dashboard/kpi-cards", {
    params: buildDashboardKpiCardsParams(params),
  });
  return parseDashboardKpiCardsResponse(data);
}

export function dashboardKpiCardsErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 403) return DASHBOARD_KPI_PERMISSION_MESSAGE;
    const body = err.response?.data;
    if (body && typeof body === "object" && "message" in body) {
      const msg = String((body as { message?: unknown }).message ?? "").trim();
      if (msg) return msg;
    }
    if (status === 500) return "Failed to load dashboard stats. Please try again.";
  }
  if (err instanceof Error && err.message) return err.message;
  return "Failed to load dashboard stats.";
}

export function isDashboardKpiPermissionError(err: unknown): boolean {
  return isAxiosError(err) && err.response?.status === 403;
}
