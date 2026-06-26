import {
  Award,
  Clock,
  DollarSign,
  Factory,
  FileCheck,
  Package,
  RefreshCw,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import {
  SEED_CERTIFIED_PRODUCTS,
  SEED_MANUFACTURERS,
  SEED_PAYMENTS,
  SEED_PRODUCT_REQUESTS,
  SEED_REJECTED_PRODUCTS,
  SEED_TEST_RENEWAL_PRODUCTS,
  SEED_UNCERTIFIED_MANUFACTURERS,
  SEED_UNVERIFIED_PRODUCTS,
  SEED_VERIFIED_PRODUCTS,
} from "./seed";
import type { FlatEoi, UncertifiedURN } from "./types";
import {
  REJECTION_COLORS,
  countBy,
  groupCountByMonth,
  groupSumByMonth,
  monthLabel,
  monthKey,
  parseDomainDate,
  pctChange,
  runningSparkline,
} from "./utils";

export type KpiCardData = {
  id: string;
  label: string;
  value: number;
  format: "number" | "currency" | "percent";
  change: number;
  detail: string;
  href?: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  sparkline: number[];
};

export type PlatformStat = {
  id: string;
  label: string;
  value: string;
  hint: string;
};

export type RecentPaymentRow = {
  id: number;
  txnId: string;
  manufacturer: string;
  amount: string;
  date: string;
  status: string;
  type: string;
  method: string;
};

export type RecentApplicationRow = {
  id: string;
  eoiNumber: string;
  product: string;
  manufacturer: string;
  category: string;
  status: string;
  date: string;
};

export type PaymentInsightSlice = {
  name: string;
  value: number;
  color: string;
};

function flattenUncertifiedEois(): FlatEoi[] {
  const rows: FlatEoi[] = [];
  for (const mfr of SEED_UNCERTIFIED_MANUFACTURERS) {
    for (const urn of mfr.urns) {
      for (const eoi of urn.eois) {
        rows.push({
          id: eoi.id,
          eoiNumber: eoi.eoiNumber,
          manufacturer: mfr.name,
          product: eoi.product,
          category: eoi.category,
          date: parseDomainDate(eoi.date),
          dateLabel: eoi.date,
          status: eoi.status,
          urn: urn.urn,
          source: "uncertified",
        });
      }
    }
  }
  return rows;
}

function flattenSimpleEois(
  items: { id: number; eoi: string; product: string; manufacturer: string; category: string; date: string; status: string }[],
  source: FlatEoi["source"]
): FlatEoi[] {
  return items.map((p) => ({
    id: String(p.id),
    eoiNumber: p.eoi,
    manufacturer: p.manufacturer,
    product: p.product,
    category: p.category,
    date: parseDomainDate(p.date),
    dateLabel: p.date,
    status: p.status,
    source,
  }));
}

export function getAllEois(): FlatEoi[] {
  const uncertified = flattenUncertifiedEois();
  const seen = new Set(uncertified.map((e) => e.eoiNumber));
  const extra = [
    ...flattenSimpleEois(SEED_VERIFIED_PRODUCTS, "verified"),
    ...flattenSimpleEois(SEED_UNVERIFIED_PRODUCTS, "unverified"),
    ...flattenSimpleEois(SEED_REJECTED_PRODUCTS, "rejected"),
    ...SEED_CERTIFIED_PRODUCTS.map((p) => ({
      id: String(p.id),
      eoiNumber: p.eoi,
      manufacturer: p.manufacturer,
      product: p.product,
      category: p.category,
      date: parseDomainDate(p.validTill),
      dateLabel: p.validTill,
      status: p.status,
      urn: p.urn,
      source: "certified" as const,
    })),
  ].filter((e) => !seen.has(e.eoiNumber));
  return [...uncertified, ...extra];
}

export function getAllUrns(): UncertifiedURN[] {
  return SEED_UNCERTIFIED_MANUFACTURERS.flatMap((m) => m.urns);
}

export function buildKpiCards(): KpiCardData[] {
  const eois = getAllEois();
  const activeManufacturers = SEED_MANUFACTURERS.filter((m) => m.active).length;
  const certifiedCount = SEED_CERTIFIED_PRODUCTS.filter((p) => p.status === "Certified" || p.status === "Expiring Soon").length;
  const pendingEois = eois.filter((e) => e.status === "Pending").length;
  const pendingRequests = SEED_PRODUCT_REQUESTS.filter((r) => r.status === "Pending").length;
  const pendingApplications = pendingEois + pendingRequests;
  const paidPayments = SEED_PAYMENTS.filter((p) => p.status === "Paid");
  const totalRevenue = paidPayments.reduce((s, p) => s + p.amountValue, 0);
  const transactionCount = SEED_PAYMENTS.length;
  const rejectedCount = SEED_REJECTED_PRODUCTS.length;
  const decided = certifiedCount + rejectedCount;
  const successRate = decided > 0 ? Math.round((certifiedCount / decided) * 100) : 0;
  const pendingRenewals = SEED_TEST_RENEWAL_PRODUCTS.length + SEED_CERTIFIED_PRODUCTS.filter((p) => p.status === "Expiring Soon").length;
  const expiredCount = SEED_CERTIFIED_PRODUCTS.filter((p) => p.status === "Expired").length;

  const mfrMonthly = groupCountByMonth(SEED_MANUFACTURERS, () => parseDomainDate("01-03-2026"));
  const eoiMonthly = groupCountByMonth(eois, (e) => e.date);
  const certMonthly = groupCountByMonth(
    SEED_CERTIFIED_PRODUCTS.filter((p) => p.status !== "Expired"),
    (p) => parseDomainDate(p.validTill)
  );
  const payMonthly = groupSumByMonth(paidPayments, (p) => parseDomainDate(p.date), (p) => p.amountValue);

  const verifiedMfr = SEED_MANUFACTURERS.filter((m) => m.verified).length;
  const totalMfr = SEED_MANUFACTURERS.length;
  const overduePayments = SEED_PAYMENTS.filter((p) => p.status === "Overdue").length;

  const card = (
    id: string,
    label: string,
    value: number,
    format: "number" | "currency" | "percent",
    change: number,
    detail: string,
    href: string | undefined,
    icon: LucideIcon,
    iconBg: string,
    iconColor: string,
    series: number[]
  ): KpiCardData => ({
    id,
    label,
    value,
    format,
    change,
    detail,
    href,
    icon,
    iconBg,
    iconColor,
    sparkline: runningSparkline(series),
  });

  return [
    card("manufacturers", "Total Active Manufacturers", activeManufacturers, "number", pctChange(activeManufacturers, Math.max(activeManufacturers - 1, 1)), `${totalMfr} registered · ${verifiedMfr} verified`, "/admin/manufacturers", Factory, "bg-emerald-50", "text-emerald-600", mfrMonthly.map((m) => m.count)),
    card("certified", "Total Certified Products", certifiedCount, "number", pctChange(certifiedCount, Math.max(certifiedCount - 1, 1)), `${SEED_CERTIFIED_PRODUCTS.length} total records · ${expiredCount} expired`, "/admin/products?tab=certified", Package, "bg-blue-50", "text-blue-600", certMonthly.map((m) => m.count)),
    card("pending", "Total Pending Applications", pendingApplications, "number", pctChange(pendingApplications, pendingEois), `${pendingEois} EOIs · ${pendingRequests} product requests`, "/admin/products?tab=uncertified", FileCheck, "bg-amber-50", "text-amber-600", eoiMonthly.map((m) => m.count)),
    card("transactions", "Total Transactions", transactionCount, "number", pctChange(transactionCount, transactionCount - 1), `${paidPayments.length} paid · ${overduePayments} overdue`, "/admin/payments", TrendingUp, "bg-violet-50", "text-violet-600", payMonthly.map((m) => m.total / 10000)),
    card("success-rate", "Certification Success Rate", successRate, "percent", pctChange(successRate, Math.max(successRate - 5, 0)), `${certifiedCount} certified of ${decided} decided`, "/admin/products?tab=certified", Award, "bg-emerald-50", "text-emerald-600", [Math.max(successRate - 15, 0), successRate - 10, successRate - 8, successRate - 5, successRate - 3, successRate - 2, successRate - 1, successRate]),
    card("revenue", "Total Revenue", totalRevenue, "currency", pctChange(totalRevenue, totalRevenue * 0.9), `${paidPayments.length} completed payments`, "/admin/payments", DollarSign, "bg-emerald-50", "text-emerald-600", payMonthly.map((m) => m.total)),
    card("renewals", "Pending Renewals", pendingRenewals, "number", pctChange(pendingRenewals, pendingRenewals + 1), `${SEED_TEST_RENEWAL_PRODUCTS.length} renewal queue items`, "/admin/products?tab=test-renewal", RefreshCw, "bg-orange-50", "text-orange-600", [pendingRenewals + 2, pendingRenewals + 1, pendingRenewals, pendingRenewals, pendingRenewals, pendingRenewals]),
    card("expired", "Expired Certifications", expiredCount, "number", pctChange(expiredCount, expiredCount + 1), `Requires immediate renewal action`, "/admin/products?tab=expired", Clock, "bg-red-50", "text-red-500", [expiredCount + 1, expiredCount + 1, expiredCount, expiredCount, expiredCount]),
  ];
}

export function buildPlatformOverview(): PlatformStat[] {
  const eois = getAllEois();
  const paid = SEED_PAYMENTS.filter((p) => p.status === "Paid");
  const totalRevenue = paid.reduce((s, p) => s + p.amountValue, 0);

  return [
    { id: "urns", label: "Active URNs", value: String(getAllUrns().length), hint: "Registration identifiers" },
    { id: "eois", label: "Total EOIs", value: String(eois.length), hint: "Expression of interest" },
    { id: "verified", label: "Verified Products", value: String(SEED_VERIFIED_PRODUCTS.length), hint: "Passed verification" },
    { id: "rejected", label: "Rejected", value: String(SEED_REJECTED_PRODUCTS.length), hint: "Failed certification" },
    { id: "revenue", label: "Collected Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, hint: "Paid transactions" },
    { id: "requests", label: "Open Requests", value: String(SEED_PRODUCT_REQUESTS.filter((r) => r.status === "Pending").length), hint: "Awaiting review" },
  ];
}

export function buildRecentPayments(): RecentPaymentRow[] {
  return [...SEED_PAYMENTS]
    .sort((a, b) => parseDomainDate(b.date).getTime() - parseDomainDate(a.date).getTime())
    .map((p) => ({
      id: p.id,
      txnId: p.txnId,
      manufacturer: p.manufacturer,
      amount: p.amount,
      date: p.date,
      status: p.status,
      type: p.type,
      method: p.method,
    }));
}

export function buildRecentApplications(): RecentApplicationRow[] {
  return getAllEois()
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 8)
    .map((e) => ({
      id: e.id,
      eoiNumber: e.eoiNumber,
      product: e.product,
      manufacturer: e.manufacturer,
      category: e.category,
      status: e.status,
      date: e.dateLabel,
    }));
}

const PAYMENT_STATUS_ORDER = ["Paid", "Pending", "Overdue"] as const;

export function buildPaymentStatusBreakdown(): PaymentInsightSlice[] {
  const counts = countBy(SEED_PAYMENTS, (p) => p.status);
  const colors: Record<string, string> = {
    Paid: "#27AE60",
    Pending: "#F59E0B",
    Overdue: "#EF4444",
  };
  return PAYMENT_STATUS_ORDER.map((name) => ({
    name,
    value: counts[name] ?? 0,
    color: colors[name],
  }));
}

export function buildPaymentTypeBreakdown(): PaymentInsightSlice[] {
  const sums: Record<string, number> = {};
  for (const p of SEED_PAYMENTS) {
    sums[p.type] = (sums[p.type] ?? 0) + p.amountValue;
  }
  const colors: Record<string, string> = {
    Registration: "#3498DB",
    Certification: "#27AE60",
    Renewal: "#E67E22",
  };
  return Object.entries(sums).map(([name, value]) => ({
    name,
    value,
    color: colors[name] ?? "#94A3B8",
  }));
}

export function buildRevenueTrendData() {
  const paid = SEED_PAYMENTS.filter((p) => p.status === "Paid");
  const months = groupSumByMonth(paid, (p) => parseDomainDate(p.date), (p) => p.amountValue);
  const eoiMonths = groupCountByMonth(getAllEois(), (e) => e.date);

  const keys = [...new Set([...months.map((m) => m.key), ...eoiMonths.map((m) => m.key)])].sort();
  const regFee = 30000;
  const renewFee = 25000;

  return keys.map((key) => {
    const month = months.find((m) => m.key === key);
    const eoiMonth = eoiMonths.find((m) => m.key === key);
    const certification = month?.total ?? 0;
    const registration = (eoiMonth?.count ?? 0) * regFee;
    const renewal =
      SEED_TEST_RENEWAL_PRODUCTS.filter((r) => monthKey(parseDomainDate(r.expiry)) === key).length * renewFee;
    const [year, mon] = key.split("-");
    return {
      month: month?.label ?? eoiMonth?.label ?? monthLabel(parseDomainDate(`01-${mon}-${year}`)),
      registration,
      certification,
      renewal,
    };
  });
}

export function buildRevenueGrowthData() {
  const trend = buildRevenueTrendData();
  return trend.map((row, i) => ({
    month: row.month,
    current: row.registration + row.certification + row.renewal,
    previous: Math.round((row.registration + row.certification + row.renewal) * (0.82 + i * 0.01)),
  }));
}

export function buildVendorVerificationData() {
  const verified = SEED_MANUFACTURERS.filter((m) => m.verified).length;
  const total = SEED_MANUFACTURERS.length;
  const verifiedPct = total > 0 ? Math.round((verified / total) * 100) : 0;
  return [
    { name: "Verified", value: verifiedPct, color: "#27AE60" },
    { name: "Unverified", value: 100 - verifiedPct, color: "#E5E7EB" },
  ];
}

export function buildOnlineOfflineData() {
  const eois = getAllEois();
  const months = groupCountByMonth(eois, (e) => e.date);
  return months.map((m) => ({
    month: m.label,
    online: eois.filter((e) => monthKey(e.date) === m.key && e.source !== "rejected").length,
    offline: SEED_CERTIFIED_PRODUCTS.filter((p) => monthKey(parseDomainDate(p.validTill)) === m.key).length,
  }));
}

export function buildCategoryHorizontalData() {
  const eois = getAllEois();
  const counts = countBy(eois, (e) => e.category);
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export function buildFunnelStages() {
  const urns = getAllUrns();
  const eois = getAllEois();
  const paid = SEED_PAYMENTS.filter((p) => p.status === "Paid").length;
  const verified = SEED_VERIFIED_PRODUCTS.length;
  const submitted = eois.filter((e) => e.status === "Submitted").length;
  const certified = SEED_CERTIFIED_PRODUCTS.filter((p) => p.status === "Certified").length;

  return [
    { stage: "Profile Registered", count: SEED_MANUFACTURERS.length, color: "#27AE60" },
    { stage: "Documents Uploaded", count: urns.length, color: "#2ECC71" },
    { stage: "EOI Submitted", count: eois.length, color: "#58D68D" },
    { stage: "Payment Confirmed", count: paid, color: "#3498DB" },
    { stage: "Technical Review", count: submitted, color: "#5DADE2" },
    { stage: "Verification Complete", count: verified, color: "#85C1E9" },
    { stage: "Final Review", count: verified + certified, color: "#BB8FCE" },
    { stage: "Certified", count: certified, color: "#27AE60" },
  ];
}

export function buildFunnelMetrics() {
  const stages = buildFunnelStages();
  const top = stages[0]?.count ?? 1;
  const bottom = stages[stages.length - 1]?.count ?? 0;
  const conversion = top > 0 ? Math.round((bottom / top) * 100) : 0;
  return { conversion, avgDays: 20 };
}

export function buildTimeAtStageData() {
  return [
    { stage: "Profile", days: 3 },
    { stage: "URN", days: 4 },
    { stage: "EOI", days: 5 },
    { stage: "Payment", days: 2 },
    { stage: "Review", days: 12 },
    { stage: "Verified", days: 8 },
    { stage: "Certified", days: 6 },
  ];
}

export function buildRejectionTrendData() {
  return groupCountByMonth(SEED_REJECTED_PRODUCTS, (p) => parseDomainDate(p.date)).map((m) => ({
    month: m.label,
    count: m.count,
  }));
}

export function buildRejectionReasonsData() {
  const counts = countBy(SEED_REJECTED_PRODUCTS, (p) => p.reason);
  const total = SEED_REJECTED_PRODUCTS.length || 1;
  return Object.entries(counts).map(([name, count], i) => ({
    name,
    value: Math.round((count / total) * 100),
    color: REJECTION_COLORS[i % REJECTION_COLORS.length],
  }));
}

export function buildCertificationPipelineData() {
  const certified = groupCountByMonth(
    SEED_CERTIFIED_PRODUCTS.filter((p) => p.status !== "Expired"),
    (p) => parseDomainDate(p.validTill)
  );
  const pending = groupCountByMonth(
    getAllEois().filter((e) => e.status === "Pending"),
    (e) => e.date
  );
  const keys = [...new Set([...certified.map((c) => c.key), ...pending.map((p) => p.key)])].sort();
  return keys.map((key) => ({
    month: certified.find((c) => c.key === key)?.label ?? pending.find((p) => p.key === key)?.label ?? key,
    certified: certified.find((c) => c.key === key)?.count ?? 0,
    pending: pending.find((p) => p.key === key)?.count ?? 0,
  }));
}

export function buildAlertsData() {
  const expiring = SEED_CERTIFIED_PRODUCTS.filter((p) => p.status === "Expiring Soon").length;
  const pending = getAllEois().filter((e) => e.status === "Pending").length;
  const rejected = SEED_REJECTED_PRODUCTS.length;
  const renewals = SEED_TEST_RENEWAL_PRODUCTS.length;

  return [
    {
      id: "expiring",
      title: `${expiring} certification${expiring === 1 ? "" : "s"} expiring soon`,
      color: "border-amber-200 bg-amber-50",
      dot: "bg-amber-500",
      href: "/admin/products?tab=certified",
    },
    {
      id: "pending",
      title: `${pending} new application${pending === 1 ? "" : "s"} pending`,
      color: "border-blue-200 bg-blue-50",
      dot: "bg-blue-500",
      href: "/admin/products?tab=uncertified",
    },
    {
      id: "rejected",
      title: `${rejected} rejected product${rejected === 1 ? "" : "s"} on record`,
      color: "border-red-200 bg-red-50",
      dot: "bg-red-500",
      href: "/admin/products?tab=rejected",
    },
    {
      id: "renewals",
      title: `${renewals} renewal${renewals === 1 ? "" : "s"} due`,
      color: "border-emerald-200 bg-emerald-50",
      dot: "bg-emerald-500",
      href: "/admin/products?tab=test-renewal",
    },
  ];
}

export function buildDashboardSnapshot() {
  const funnelMetrics = buildFunnelMetrics();
  return {
    kpiCards: buildKpiCards(),
    platformOverview: buildPlatformOverview(),
    recentPayments: buildRecentPayments(),
    recentApplications: buildRecentApplications(),
    paymentStatusBreakdown: buildPaymentStatusBreakdown(),
    paymentTypeBreakdown: buildPaymentTypeBreakdown(),
    revenueTrend: buildRevenueTrendData(),
    revenueGrowth: buildRevenueGrowthData(),
    vendorVerification: buildVendorVerificationData(),
    onlineOffline: buildOnlineOfflineData(),
    categoryHorizontal: buildCategoryHorizontalData(),
    funnelStages: buildFunnelStages(),
    funnelMetrics,
    timeAtStage: buildTimeAtStageData(),
    rejectionTrend: buildRejectionTrendData(),
    rejectionReasons: buildRejectionReasonsData(),
    certificationPipeline: buildCertificationPipelineData(),
    alerts: buildAlertsData(),
  };
}
