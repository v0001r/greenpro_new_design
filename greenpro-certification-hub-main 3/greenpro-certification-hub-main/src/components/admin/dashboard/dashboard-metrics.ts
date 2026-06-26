import {
  categoryDistribution,
  certifiedData,
  verifiedData,
  revenueTrend,
  rejectedData,
  expiredImpact,
  statusBreakdown,
  categoryPerformance,
} from "./dashboard-data";

/** Manufacturer counts — aligned with verifiedData pie + KPI row */
export const manufacturerStats = {
  verified: verifiedData[0].value,
  unverified: verifiedData[1].value,
  get total() {
    return this.verified + this.unverified;
  },
  get verifiedPct() {
    return (this.verified / this.total) * 100;
  },
};

/** Product / certification counts — aligned with certified vs uncertified bar series */
export function getLatestCertifiedSnapshot() {
  return certifiedData[certifiedData.length - 1];
}

export const certificationStats = {
  get latest() {
    return getLatestCertifiedSnapshot();
  },
  get certifiedCount() {
    return this.latest.certified;
  },
  get uncertifiedCount() {
    return this.latest.uncertified;
  },
  get certificationRatePct() {
    const { certified, uncertified } = this.latest;
    return (certified / (certified + uncertified)) * 100;
  },
};

/** Certified vs un-certified — latest month from certifiedData */
export function getLatestCertifiedMonthSnapshot() {
  return certifiedData[certifiedData.length - 1];
}

export const productPipelineStats = {
  get latest() {
    return getLatestCertifiedMonthSnapshot();
  },
  get certifiedSharePct() {
    const { certified, uncertified } = this.latest;
    return (certified / (certified + uncertified)) * 100;
  },
  get detail() {
    const { certified, uncertified } = this.latest;
    return `${certified} certified vs ${uncertified} un-certified`;
  },
};

export const dashboardInsights = [
  {
    label: "Verified manufacturers",
    value: `${manufacturerStats.verifiedPct.toFixed(1)}%`,
    detail: `${manufacturerStats.verified} of ${manufacturerStats.total} verified`,
    progress: manufacturerStats.verifiedPct,
    color: "#15803D",
    href: "/admin/manufacturers?tab=verified",
  },
  {
    label: "Certification rate",
    value: `${certificationStats.certificationRatePct.toFixed(1)}%`,
    detail: `${certificationStats.certifiedCount} certified vs ${certificationStats.uncertifiedCount} un-certified (latest month)`,
    progress: certificationStats.certificationRatePct,
    color: "#007AFF",
    href: "/admin/products?tab=certified",
  },
  {
    label: "Certified share",
    value: `${productPipelineStats.certifiedSharePct.toFixed(0)}%`,
    detail: productPipelineStats.detail,
    progress: productPipelineStats.certifiedSharePct,
    color: "#30B0C7",
    href: "/admin/products?tab=certified",
  },
] as const;

export function getRevenueSubtitle() {
  const first = revenueTrend[0].revenue;
  const last = revenueTrend[revenueTrend.length - 1].revenue;
  const yoy = Math.round(((last - first) / first) * 100);
  return `Revenue grew ${yoy}% YoY with strongest performance in Q4.`;
}

export function getCategoryBarSubtitle() {
  const top = [...categoryDistribution].sort((a, b) => b.products - a.products)[0];
  return `${top.name} leads with ${top.products} products and ₹${(top.sales / 1000).toFixed(1)}K in sales.`;
}

export function getCategoryPieSubtitle() {
  const top3 = [...categoryPerformance].sort((a, b) => b.value - a.value).slice(0, 3);
  const share = top3.reduce((s, c) => s + c.value, 0);
  return `Top 3 categories contribute ${share}% of sales.`;
}

export function getStatusPieSubtitle() {
  const certified = statusBreakdown.find((s) => s.name === "Certified");
  return `Certified products make up ${certified?.value ?? 0}% of the portfolio.`;
}

export function getCertifiedBarSubtitle() {
  const first = certifiedData[0];
  const last = certifiedData[certifiedData.length - 1];
  const growth = Math.round(((last.certified - first.certified) / first.certified) * 100);
  return `Certifications grew ${growth}% from ${first.month} to ${last.month}.`;
}

export function getVerifiedPieSubtitle() {
  return `${manufacturerStats.verifiedPct.toFixed(1)}% verified — target 85% by Q3.`;
}

export function getExpiredSubtitle() {
  const peak = [...expiredImpact].sort((a, b) => b.expired - a.expired)[0];
  return `${peak.month} had the highest expiry count (${peak.expired}).`;
}

export function getRejectedSubtitle() {
  const peak = [...rejectedData].sort((a, b) => b.count - a.count)[0];
  return `${peak.month} had the highest rejection rate (${peak.count}).`;
}

export function getCertifiedUncertifiedTrendSubtitle() {
  const first = certifiedData[0];
  const last = certifiedData[certifiedData.length - 1];
  const certifiedGrowth = Math.round(((last.certified - first.certified) / first.certified) * 100);
  const uncertifiedChange = Math.round(((last.uncertified - first.uncertified) / first.uncertified) * 100);
  return `Certified products grew ${certifiedGrowth}% while un-certified volume changed ${uncertifiedChange}%.`;
}

