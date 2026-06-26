import {
  AlertTriangle,
  Award,
  BadgeCheck,
  BarChart3,
  Clock,
  DollarSign,
  Factory,
  FileCheck,
  FileX,
  GitBranch,
  Package,
  RefreshCw,
  ShieldCheck,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  categoryDistribution,
  certifiedData,
  expiredImpact,
  rejectedData,
  revenueTrend,
  statusBreakdown,
  verifiedData,
} from "./dashboard-data";
import type {
  DashboardAlert,
  DashboardFilters,
  FunnelStage,
  KpiMetric,
} from "./dashboard-types";

/** Mock filter multiplier — narrows metrics when filters are applied */
function filterScale(filters: DashboardFilters): number {
  let scale = 1;
  const narrow = [
    filters.year,
    filters.month,
    filters.manufacturer,
    filters.category,
    filters.sector,
    filters.status,
    filters.location,
  ].filter((f) => !f.startsWith("All")).length;

  if (filters.period === "This Week") scale *= 0.28;
  else if (filters.period === "This Quarter") scale *= 2.8;
  else if (filters.period === "This Year") scale *= 11;

  scale *= 1 - narrow * 0.08;
  return Math.max(0.35, Math.min(scale, 1.2));
}

function fmtCurrency(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${Math.round(n)}`;
}

function fmtPct(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}

export function getRevenueBreakdown(filters: DashboardFilters) {
  const scale = filterScale(filters);
  const registration = Math.round(185000 * scale);
  const certification = Math.round(342000 * scale);
  const renewal = Math.round(128000 * scale);
  const total = registration + certification + renewal;
  const prevTotal = total * 0.92;
  const growth = ((total - prevTotal) / prevTotal) * 100;

  return {
    total,
    registration,
    certification,
    renewal,
    growth,
    avgPerManufacturer: Math.round(total / (470 * scale)),
    conversionRate: 68.4 - (1 - scale) * 5,
  };
}

export function getUrnFunnel(filters: DashboardFilters): FunnelStage[] {
  const scale = filterScale(filters);
  const eoi = Math.round(420 * scale);
  const proposal = Math.round(310 * scale);
  const payment = Math.round(245 * scale);
  const review = Math.round(198 * scale);
  const certified = Math.round(156 * scale);

  return [
    { stage: "EOI", count: eoi },
    { stage: "Proposal", count: proposal, dropOff: ((eoi - proposal) / eoi) * 100 },
    { stage: "Payment", count: payment, dropOff: ((proposal - payment) / proposal) * 100 },
    { stage: "Technical Review", count: review, dropOff: ((payment - review) / payment) * 100 },
    { stage: "Certified", count: certified, dropOff: ((review - certified) / review) * 100 },
  ];
}

export function getCategoryKpis(filters: DashboardFilters) {
  const scale = filterScale(filters);
  const categories = categoryDistribution.length;
  const certified = Math.round(1016 * scale);
  const density = certified / categories;
  const top = [...categoryDistribution].sort((a, b) => b.products - a.products)[0];

  return {
    categories,
    certified,
    density,
    topCategory: top.name,
    topCertifications: top.products,
    growthRate: 14.2 * scale,
    mostRejected: "Chemicals",
    rejectedCount: Math.round(42 * scale),
  };
}

export function getRiskMetrics(filters: DashboardFilters) {
  const scale = filterScale(filters);
  const expiring30 = Math.round(38 * scale);
  const expiring60 = Math.round(72 * scale);
  const expiredLeakage = Math.round(28500 * scale);
  const rejectedLeakage = Math.round(15200 * scale);
  const droppedUrns = Math.round(64 * scale);
  const slaCompliance = 91.5 - (1 - scale) * 4;

  return {
    expiring30,
    expiring60,
    revenueLeakage: expiredLeakage + rejectedLeakage + droppedUrns * 800,
    slaCompliance,
  };
}

export function getOperationalKpis(filters: DashboardFilters) {
  const scale = filterScale(filters);
  const pendingUrns = Math.round(198 * scale);
  const avgCertDays = Math.round(42 - (scale - 0.5) * 8);
  const proposalAccept = 76.5 + scale * 3;
  const rejectionRate = 8.2 + (1 - scale) * 2;

  return { pendingUrns, avgCertDays, proposalAccept, rejectionRate };
}

export function getComplianceKpis(filters: DashboardFilters) {
  const verified = verifiedData[0].value;
  const total = verified + verifiedData[1].value;
  const verifiedRatio = (verified / total) * 100;
  const rejectedRatio = 4.2;
  const docApproval = 88.6;
  const expiredRatio = (statusBreakdown.find((s) => s.name === "Expired")?.value ?? 6);
  const siteVisit = 94.2;

  return { verifiedRatio, rejectedRatio, docApproval, expiredRatio, siteVisit };
}

export function getFilteredRevenueTrend(filters: DashboardFilters) {
  const scale = filterScale(filters);
  return revenueTrend.map((d) => ({ ...d, revenue: Math.round(d.revenue * scale) }));
}

export function getFilteredCertifiedData(filters: DashboardFilters) {
  const scale = filterScale(filters);
  return certifiedData.map((d) => ({
    ...d,
    certified: Math.round(d.certified * scale),
    uncertified: Math.round(d.uncertified * scale),
  }));
}

export function getFilteredCategoryDistribution(filters: DashboardFilters) {
  const scale = filterScale(filters);
  if (filters.category !== "All Categories") {
    return categoryDistribution
      .filter((c) => c.name === filters.category)
      .map((c) => ({
        ...c,
        products: Math.round(c.products * scale),
        sales: Math.round(c.sales * scale),
      }));
  }
  return categoryDistribution.map((c) => ({
    ...c,
    products: Math.round(c.products * scale),
    sales: Math.round(c.sales * scale),
  }));
}

export function buildKpiMetrics(filters: DashboardFilters): KpiMetric[] {
  const rev = getRevenueBreakdown(filters);
  const ops = getOperationalKpis(filters);
  const comp = getComplianceKpis(filters);
  const cat = getCategoryKpis(filters);
  const risk = getRiskMetrics(filters);

  return [
    {
      id: "total-revenue",
      label: "Total Revenue",
      value: fmtCurrency(rev.total),
      change: `${rev.growth >= 0 ? "+" : ""}${rev.growth.toFixed(1)}%`,
      positive: rev.growth >= 0,
      definition: "Registration + Certification + Renewal revenue",
      icon: DollarSign,
      iconBg: "bg-[#FFF4E5]",
      iconColor: "text-[#FF9500]",
      category: "business",
    },
    {
      id: "revenue-growth",
      label: "Revenue Growth",
      value: fmtPct(rev.growth),
      change: "vs previous period",
      positive: rev.growth >= 0,
      formula: "(Current − Previous) / Previous × 100",
      icon: TrendingUp,
      iconBg: "bg-[#DCFCE7]",
      iconColor: "text-[#15803D]",
      category: "business",
    },
    {
      id: "avg-revenue-mfr",
      label: "Avg Revenue / Manufacturer",
      value: fmtCurrency(rev.avgPerManufacturer),
      change: "+6.1%",
      positive: true,
      icon: Factory,
      iconBg: "bg-[#E8F4FF]",
      iconColor: "text-[#007AFF]",
      category: "business",
    },
    {
      id: "cert-conversion",
      label: "Certification Conversion",
      value: fmtPct(rev.conversionRate),
      change: "+2.4%",
      positive: true,
      formula: "Certified / Submitted × 100",
      icon: Target,
      iconBg: "bg-[#F3E8FF]",
      iconColor: "text-[#AF52DE]",
      category: "business",
    },
    {
      id: "avg-cert-time",
      label: "Avg Certification Time",
      value: `${ops.avgCertDays} days`,
      change: "-3 days",
      positive: true,
      definition: "EOI submission to certification",
      icon: Timer,
      iconBg: "bg-[#E8F4FF]",
      iconColor: "text-[#007AFF]",
      category: "operations",
    },
    {
      id: "pending-urns",
      label: "Pending URNs",
      value: String(ops.pendingUrns),
      change: "-5.2%",
      positive: true,
      icon: Clock,
      iconBg: "bg-[#FFEBEE]",
      iconColor: "text-[#FF3B30]",
      category: "operations",
    },
    {
      id: "proposal-accept",
      label: "Proposal Acceptance",
      value: fmtPct(ops.proposalAccept),
      change: "+1.8%",
      positive: true,
      formula: "Accepted / Sent × 100",
      icon: GitBranch,
      iconBg: "bg-[#DCFCE7]",
      iconColor: "text-[#15803D]",
      category: "operations",
    },
    {
      id: "rejection-rate",
      label: "Rejection / Rework",
      value: fmtPct(ops.rejectionRate),
      change: "-0.6%",
      positive: true,
      icon: XCircle,
      iconBg: "bg-[#FFF4E5]",
      iconColor: "text-[#FF9500]",
      category: "operations",
    },
    {
      id: "verified-mfr",
      label: "Verified Manufacturers",
      value: fmtPct(comp.verifiedRatio),
      change: "+3.1%",
      positive: true,
      icon: BadgeCheck,
      iconBg: "bg-[#DCFCE7]",
      iconColor: "text-[#15803D]",
      category: "compliance",
    },
    {
      id: "doc-approval",
      label: "Document Approval",
      value: fmtPct(comp.docApproval),
      change: "+0.9%",
      positive: true,
      icon: FileCheck,
      iconBg: "bg-[#E8F4FF]",
      iconColor: "text-[#007AFF]",
      category: "compliance",
    },
    {
      id: "expired-ratio",
      label: "Expired Product Ratio",
      value: fmtPct(comp.expiredRatio),
      change: "-0.4%",
      positive: true,
      icon: FileX,
      iconBg: "bg-[#FFEBEE]",
      iconColor: "text-[#FF3B30]",
      category: "compliance",
    },
    {
      id: "site-visit",
      label: "Site Visit Compliance",
      value: fmtPct(comp.siteVisit),
      change: "+1.2%",
      positive: true,
      icon: ShieldCheck,
      iconBg: "bg-[#F3E8FF]",
      iconColor: "text-[#AF52DE]",
      category: "compliance",
    },
    {
      id: "cert-density",
      label: "Certification Density",
      value: cat.density.toFixed(1),
      change: "+8 products/cat",
      positive: true,
      formula: "Certified products / categories",
      icon: BarChart3,
      iconBg: "bg-[#DCFCE7]",
      iconColor: "text-[#15803D]",
      category: "products",
    },
    {
      id: "category-growth",
      label: "Category Growth",
      value: fmtPct(cat.growthRate),
      change: "vs previous period",
      positive: cat.growthRate >= 0,
      icon: Package,
      iconBg: "bg-[#E8F4FF]",
      iconColor: "text-[#007AFF]",
      category: "products",
    },
    {
      id: "top-category",
      label: "Top Category",
      value: cat.topCategory,
      change: `${cat.topCertifications} certs`,
      positive: true,
      icon: Award,
      iconBg: "bg-[#FFF4E5]",
      iconColor: "text-[#FF9500]",
      category: "products",
    },
    {
      id: "revenue-leakage",
      label: "Revenue Leakage",
      value: fmtCurrency(risk.revenueLeakage),
      change: "+4.1%",
      positive: false,
      definition: "Expired + rejected + dropped URNs",
      icon: TrendingDown,
      iconBg: "bg-[#FFEBEE]",
      iconColor: "text-[#FF3B30]",
      category: "risk",
    },
    {
      id: "renewal-30",
      label: "Expiring in 30 Days",
      value: String(risk.expiring30),
      change: "renewal risk",
      positive: false,
      icon: AlertTriangle,
      iconBg: "bg-[#FFF4E5]",
      iconColor: "text-[#FF9500]",
      category: "risk",
    },
    {
      id: "sla-compliance",
      label: "SLA Compliance",
      value: fmtPct(risk.slaCompliance),
      change: "+2.0%",
      positive: true,
      icon: RefreshCw,
      iconBg: "bg-[#DCFCE7]",
      iconColor: "text-[#15803D]",
      category: "risk",
    },
  ];
}

export function getOverviewKpis(metrics: KpiMetric[]): KpiMetric[] {
  const ids = [
    "total-revenue",
    "cert-conversion",
    "pending-urns",
    "verified-mfr",
  ];
  return metrics.filter((m) => ids.includes(m.id));
}

export function getKpisByCategory(metrics: KpiMetric[], category: KpiMetric["category"]) {
  return metrics.filter((m) => m.category === category);
}

export function buildDashboardAlerts(filters: DashboardFilters): DashboardAlert[] {
  const rev = getRevenueBreakdown(filters);
  const ops = getOperationalKpis(filters);
  const cat = getCategoryKpis(filters);
  const risk = getRiskMetrics(filters);

  const alerts: DashboardAlert[] = [];

  if (rev.growth < 5) {
    alerts.push({
      id: "revenue-decline",
      type: "warning",
      title: "Revenue growth slowing",
      message: `Growth at ${rev.growth.toFixed(1)}% — review certification pipeline and renewals.`,
      href: "/admin/payments",
    });
  } else {
    alerts.push({
      id: "revenue-healthy",
      type: "success",
      title: "Revenue on track",
      message: `Revenue grew ${rev.growth.toFixed(1)}% in the selected period.`,
      href: "/admin/payments",
    });
  }

  if (ops.rejectionRate > 10) {
    alerts.push({
      id: "rejection-high",
      type: "danger",
      title: "Rejection rate elevated",
      message: `${ops.rejectionRate.toFixed(1)}% of submissions rejected — review quality gates.`,
      href: "/admin/products?tab=uncertified",
    });
  }

  alerts.push({
    id: "top-category",
    type: "info",
    title: `${cat.topCategory} is top performing`,
    message: `Highest certifications (${cat.topCertifications}) and strong revenue contribution.`,
    href: "/admin/categories",
  });

  if (risk.expiring30 > 30) {
    alerts.push({
      id: "renewal-risk",
      type: "warning",
      title: "Renewal risk alert",
      message: `${risk.expiring30} products expiring within 30 days — initiate outreach.`,
      href: "/admin/products?tab=certified",
    });
  }

  if (rev.conversionRate < 65) {
    alerts.push({
      id: "conversion-drop",
      type: "warning",
      title: "Certification conversion dipped",
      message: `Conversion at ${rev.conversionRate.toFixed(1)}% — check EOI → certified funnel.`,
      href: "/admin/products?tab=eoi",
    });
  }

  return alerts;
}

export function getRevenueBreakdownChart(filters: DashboardFilters) {
  const rev = getRevenueBreakdown(filters);
  return [
    { name: "Registration", value: rev.registration, color: "#15803D" },
    { name: "Certification", value: rev.certification, color: "#007AFF" },
    { name: "Renewal", value: rev.renewal, color: "#FF9500" },
  ];
}

export function getRatioChartData() {
  return [
    { name: "Verified Mfr", value: 72.8, color: "#15803D" },
    { name: "Doc Approved", value: 88.6, color: "#007AFF" },
    { name: "SLA Met", value: 91.5, color: "#30B0C7" },
    { name: "Site Visits", value: 94.2, color: "#AF52DE" },
  ];
}

export function getRejectedByCategory(filters: DashboardFilters) {
  const scale = filterScale(filters);
  return [
    { name: "Chemicals", count: Math.round(42 * scale) },
    { name: "Steel", count: Math.round(28 * scale) },
    { name: "Building", count: Math.round(22 * scale) },
    { name: "Cement", count: Math.round(15 * scale) },
    { name: "Energy", count: Math.round(11 * scale) },
  ];
}

export function getRenewalRiskChart(filters: DashboardFilters) {
  const risk = getRiskMetrics(filters);
  return [
    { name: "30 days", count: risk.expiring30, color: "#FF3B30" },
    { name: "60 days", count: risk.expiring60, color: "#FF9500" },
    { name: "90+ days", count: Math.round(120 * filterScale(filters)), color: "#15803D" },
  ];
}

export { filterScale };
