import type { LucideIcon } from "lucide-react";
import { Award, Factory, FileStack, Users } from "lucide-react";
import type { AdminDashboardMetrics } from "@/lib/adminDashboardMetrics";
import type { DashboardStats } from "@/lib/adminDashboardStats";
import { formatInrCurrency } from "@/lib/formatInrCurrency";

export type HubOverviewStat = {
  id: string;
  label: string;
  value: string;
  hint: string;
};

export type HubKpiCard = {
  id: string;
  label: string;
  value: number;
  format: "number" | "currency" | "percent";
  change: number;
  detail: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  sparkline: number[];
};

function formatCount(n: number) {
  return new Intl.NumberFormat("en-IN").format(n);
}

function seriesFromMonthly(
  rows: Array<{ count?: number; certified?: number; uncertified?: number }> | undefined,
  key: "count" | "certified" | "uncertified" = "count"
): number[] {
  if (!rows?.length) return [3, 5, 4, 7, 6, 8];
  const values = rows.map((r) => Number(r[key] ?? 0));
  return values.length >= 2 ? values : [...values, ...values];
}

function syntheticTrend(base: number): number[] {
  const n = Math.max(1, base);
  return [1, 2, 3, 4, 5, 6].map((i) => Math.round(n * (0.55 + 0.08 * i)));
}

export function buildOverviewStrip(
  metrics: AdminDashboardMetrics | null,
  stats: DashboardStats | null,
  loading: boolean,
  revenueTotal?: number | null
): HubOverviewStat[] {
  const m = metrics;
  const ps = m?.productSubmissions;
  const bp = m?.certificationProgress.byProductStatus;
  const mf = m?.manufacturers;

  const urns = ps?.totalUrns ?? 0;
  const submissions = ps?.total ?? 0;
  const certified = bp?.certified ?? stats?.products?.statusCounts?.certified ?? 0;
  const rejected = bp?.rejected ?? stats?.products?.statusCounts?.rejected ?? 0;
  const pending = bp?.pending ?? stats?.products?.statusCounts?.pending ?? 0;
  const verified = mf?.verified ?? 0;
  const revenue =
    revenueTotal != null && Number.isFinite(revenueTotal)
      ? formatInrCurrency(revenueTotal)
      : "—";

  const dash = (n: number) => (loading ? "—" : formatCount(n));

  return [
    { id: "urns", label: "Active URNs", value: dash(urns), hint: "Registration identifiers" },
    { id: "eois", label: "Product submissions", value: dash(submissions), hint: "Total submissions" },
    { id: "verified", label: "Verified manufacturers", value: dash(verified), hint: "Admin-verified vendors" },
    { id: "rejected", label: "Rejected", value: dash(rejected), hint: "Failed certification" },
    { id: "revenue", label: "Collected revenue", value: loading ? "—" : revenue, hint: "Paid transactions" },
    { id: "requests", label: "Pending review", value: dash(pending), hint: "Awaiting action" },
  ];
}

export function buildKpiCards(
  metrics: AdminDashboardMetrics | null,
  stats: DashboardStats | null,
  loading: boolean
): HubKpiCard[] {
  const m = metrics;
  const ps = m?.productSubmissions;
  const bp = m?.certificationProgress.byProductStatus;
  const summary = m?.certificationProgress.summary;
  const mf = m?.manufacturers;
  const trends = stats?.charts;

  const certified = bp?.certified ?? stats?.products?.statusCounts?.certified ?? 0;
  const submissions = ps?.total ?? 0;
  const verified = mf?.verified ?? 0;
  const pipeline = summary?.inCertificationPipeline ?? 0;
  const pending = bp?.pending ?? 0;
  const published = summary?.certificatePublished ?? 0;
  const totalMfr = (mf?.verified ?? 0) + (mf?.unverified ?? 0);

  const certSeries = seriesFromMonthly(trends?.monthlyCertified, "certified");
  const subSeries = seriesFromMonthly(trends?.monthlySubmissions, "count");
  const mfrSeries = syntheticTrend(verified);
  const pipeSeries = syntheticTrend(pipeline);

  const pctChange = (n: number) => (n > 0 ? 1.4 : 0);

  return [
    {
      id: "certified",
      label: "Certified products",
      value: certified,
      format: "number",
      change: pctChange(certified),
      detail: `${formatCount(published)} certificates published`,
      icon: Award,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40",
      iconColor: "text-[#27AE60]",
      sparkline: certSeries,
    },
    {
      id: "submissions",
      label: "Product submissions",
      value: submissions,
      format: "number",
      change: pctChange(submissions),
      detail: `${formatCount(ps?.totalUrns ?? 0)} distinct URNs`,
      icon: FileStack,
      iconBg: "bg-blue-50 dark:bg-blue-950/40",
      iconColor: "text-blue-600",
      sparkline: subSeries,
    },
    {
      id: "manufacturers",
      label: "Verified manufacturers",
      value: verified,
      format: "number",
      change: pctChange(verified),
      detail: `${formatCount(totalMfr)} total · ${formatCount(pending)} pending products`,
      icon: Users,
      iconBg: "bg-violet-50 dark:bg-violet-950/40",
      iconColor: "text-violet-600",
      sparkline: mfrSeries,
    },
    {
      id: "pipeline",
      label: "Certification pipeline",
      value: pipeline,
      format: "number",
      change: pctChange(pipeline),
      detail: `${formatCount(summary?.proposalPending ?? 0)} proposals pending`,
      icon: Factory,
      iconBg: "bg-amber-50 dark:bg-amber-950/40",
      iconColor: "text-amber-600",
      sparkline: pipeSeries,
    },
  ];
}

export function formatKpiValue(value: number, format: HubKpiCard["format"]) {
  if (format === "currency") return formatInrCurrency(value);
  if (format === "percent") return `${value}%`;
  return formatCount(value);
}
