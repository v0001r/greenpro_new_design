import type { AdminDashboardMetrics } from "@/lib/adminDashboardMetrics";
import type { DashboardChartSlice } from "@/lib/adminDashboardStats";

export type PieSlice = { name: string; value: number; color: string };

const COLORS = {
  pending: "hsl(45, 80%, 55%)",
  approved: "hsl(38, 92%, 50%)",
  certified: "hsl(180, 60%, 45%)",
  rejected: "hsl(0, 84%, 60%)",
  expired: "hsl(217, 91%, 60%)",
  verified: "hsl(142, 72%, 29%)",
  unverified: "hsl(217, 91%, 60%)",
  active: "hsl(38, 92%, 50%)",
  inactive: "hsl(280, 60%, 50%)",
  uncertified: "hsl(45, 80%, 55%)",
  renewed: "hsl(280, 60%, 50%)",
};

const SLICE_COLOR_BY_KEY: Record<string, string> = {
  certified: COLORS.certified,
  uncertified: COLORS.uncertified,
  expired: COLORS.expired,
  renewed: COLORS.renewed,
  pending: COLORS.pending,
  approved: COLORS.approved,
  rejected: COLORS.rejected,
};

export function colorForChartKey(key: string, index = 0): string {
  const k = key.trim().toLowerCase();
  if (SLICE_COLOR_BY_KEY[k]) return SLICE_COLOR_BY_KEY[k];
  const palette = [
    COLORS.certified,
    COLORS.uncertified,
    COLORS.expired,
    COLORS.renewed,
    COLORS.pending,
    COLORS.approved,
  ];
  return palette[index % palette.length] ?? "hsl(217, 91%, 60%)";
}

export function breakdownChartToPie(chart: DashboardChartSlice[]): PieSlice[] {
  return chart
    .filter((s) => s.count > 0)
    .map((s, i) => ({
      name: s.label,
      value: s.count,
      color: colorForChartKey(s.key, i),
    }));
}

export function certifiedPercentFromTotals(totals: {
  totalProducts: number;
  certifiedProducts: number;
}): number | null {
  if (totals.totalProducts <= 0) return null;
  return Math.round((totals.certifiedProducts / totals.totalProducts) * 1000) / 10;
}

export function buildProductStatusPie(metrics: AdminDashboardMetrics | null): PieSlice[] {
  if (!metrics) return [];
  const b = metrics.certificationProgress.byProductStatus;
  return [
    { name: "Pending", value: b.pending, color: COLORS.pending },
    { name: "Approved", value: b.approved, color: COLORS.approved },
    { name: "Certified", value: b.certified, color: COLORS.certified },
    { name: "Rejected", value: b.rejected, color: COLORS.rejected },
    { name: "Expired", value: b.expired, color: COLORS.expired },
  ].filter((s) => s.value > 0);
}

export function buildCertifiedPie(metrics: AdminDashboardMetrics | null): PieSlice[] {
  if (!metrics) return [];
  const certified = metrics.certificationProgress.byProductStatus.certified;
  const total = metrics.productSubmissions.total;
  const uncertified = Math.max(0, total - certified);
  if (certified <= 0 && uncertified <= 0) return [];
  return [
    { name: "Certified", value: certified, color: COLORS.certified },
    { name: "Uncertified", value: uncertified, color: COLORS.uncertified },
  ];
}

export function buildManufacturerBar(metrics: AdminDashboardMetrics | null) {
  if (!metrics) return [];
  const m = metrics.manufacturers;
  return [
    { name: "Verified", count: m.verified },
    { name: "Unverified", count: m.unverified },
    { name: "Verified active", count: m.verifiedActive },
    { name: "Verified inactive", count: m.verifiedInactive },
  ].filter((r) => r.count > 0);
}

export function buildUrnStatusBar(metrics: AdminDashboardMetrics | null) {
  if (!metrics) return [];
  return metrics.certificationProgress.byUrnStatus
    .filter((r) => r.count > 0)
    .map((r) => ({ name: r.label, count: r.count }));
}

export function certifiedPiePercent(metrics: AdminDashboardMetrics | null): number | null {
  const slices = buildCertifiedPie(metrics);
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return null;
  const certified = slices.find((s) => s.name === "Certified")?.value ?? 0;
  return Math.round((certified / total) * 1000) / 10;
}

export function hasChartSlices(data: PieSlice[]): boolean {
  return data.some((s) => s.value > 0);
}
