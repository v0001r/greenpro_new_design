import {
  categoryDistribution,
  categoryPerformance,
  certifiedData,
  expiredImpact,
  rejectedData,
  revenueTrend,
  verifiedData,
} from "./dashboard-data";
import type { DateRangeFilter, PeriodFilter } from "./dashboard-filters";
import { dateRangeScale, periodScale } from "./dashboard-filters";

export function getCategoryBarData(range: DateRangeFilter) {
  const scale = dateRangeScale(range);
  return categoryDistribution.map((c) => ({
    name: c.name,
    products: Math.round(c.products * scale),
  }));
}

export function getCategoryPieData(range: DateRangeFilter) {
  const scale = dateRangeScale(range);
  return categoryPerformance.map((c) => ({
    ...c,
    value: Math.round(c.value * scale * 10) / 10,
  }));
}

/** Online products only — offline count is 0 per spec */
export function getOnlineOfflineBar(period: PeriodFilter) {
  const scale = periodScale(period);
  const online = Math.round(1707 * scale);
  return [{ name: "Online", count: online, color: "#15803D" }];
}

export function getOnlineOfflinePie(period: PeriodFilter) {
  const scale = periodScale(period);
  const online = Math.round(1707 * scale);
  return [{ name: "Online Products", value: online, color: "#15803D" }];
}

export function getManufacturerPie() {
  return verifiedData.map((d) => ({ ...d }));
}

export function getOnlineCertifiedBar(period: PeriodFilter, range: DateRangeFilter) {
  const scale = periodScale(period) * dateRangeScale(range);
  return certifiedData.map((d) => ({
    month: d.month,
    certified: Math.round(d.certified * scale),
    uncertified: Math.round(d.uncertified * scale),
  }));
}

export function getOnlineCertifiedPie(period: PeriodFilter, range: DateRangeFilter) {
  const scale = periodScale(period) * dateRangeScale(range);
  const latest = certifiedData[certifiedData.length - 1];
  const certified = Math.round(latest.certified * scale);
  const uncertified = Math.round(latest.uncertified * scale);
  return [
    { name: "Certified (Online)", value: certified, color: "#15803D" },
    { name: "Un-certified (Online)", value: uncertified, color: "#007AFF" },
  ];
}

export function getExpiredLineData() {
  return expiredImpact.map((d) => ({
    month: d.month,
    expired: d.expired,
    impact: d.impact,
  }));
}

export function getRejectedBarData() {
  return rejectedData.map((d) => ({ month: d.month, count: d.count }));
}

export function getRejectedReasonsPie() {
  return [
    { name: "Documentation", value: 38, color: "#FF3B30" },
    { name: "Standards", value: 27, color: "#FF9500" },
    { name: "Materials", value: 21, color: "#007AFF" },
    { name: "Other", value: 14, color: "#8E8E93" },
  ];
}

export function getRegistrationRevenue(period: PeriodFilter) {
  const scale = periodScale(period);
  const total = 250000 * scale;
  return {
    total,
    monthly: revenueTrend.map((d) => ({
      month: d.month,
      amount: Math.round(d.revenue * 0.35 * scale),
    })),
  };
}

export function getCertificationRevenue(period: PeriodFilter) {
  const scale = periodScale(period);
  const total = 128000 * scale;
  return {
    total,
    monthly: revenueTrend.map((d) => ({
      month: d.month,
      amount: Math.round(d.revenue * 0.5 * scale),
    })),
  };
}

export function getRenewalRevenue(period: PeriodFilter) {
  const scale = periodScale(period);
  const total = 8000 * scale;
  return {
    total,
    monthly: revenueTrend.map((d) => ({
      month: d.month,
      amount: Math.round(d.revenue * 0.08 * scale),
    })),
  };
}

export function getTotalProductsDonut() {
  return [
    { name: "Online Certified", value: 1707, color: "#15803D" },
    { name: "Un-certified", value: 1245, color: "#007AFF" },
    { name: "Pending", value: 612, color: "#FF9500" },
    { name: "Expired", value: 178, color: "#FF3B30" },
    { name: "Rejected", value: 100, color: "#8E8E93" },
  ];
}
