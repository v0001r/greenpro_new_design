import { api } from "@/lib/api";
import type { DashboardProductScopeFilters, DashboardTrendFilters } from "@/lib/dashboardFilterState";

export type DashboardChartSlice = {
  key: string;
  label: string;
  count: number;
};

export type StatusBreakdownTotals = {
  certified: number;
  uncertified: number;
  expired: number;
  renewed: number;
  rejected: number;
  total: number;
};

export type CertifiedVsUncertifiedTotals = {
  totalProducts: number;
  certifiedProducts: number;
  uncertifiedProducts: number;
};

export type UrnPipelineStep = {
  key: string;
  label: string;
  order: number;
  count: number;
};

export type CategoryCertifiedRow = {
  name: string;
  certifiedProducts: number;
  products: number;
};

export type ProductStatusCounts = {
  pending: number;
  approved: number;
  certified: number;
  rejected: number;
  expired: number;
  total: number;
};

export type DashboardStatsTrendCharts = {
  monthlySubmissions: Array<{ month: string; count: number }>;
  monthlyCertified: Array<{ month: string; certified: number; uncertified: number }>;
  onlineOffline: Array<{ month: string; online: number; offline: number }>;
};

export type DashboardStats = {
  appliedFilters: Record<string, unknown> & {
    countsScope?: string;
    revenueScope?: string;
  };
  products: {
    statusBreakdown: {
      totals: StatusBreakdownTotals;
      chart: DashboardChartSlice[];
    };
    certifiedVsUncertified: {
      totals: CertifiedVsUncertifiedTotals;
      chart: DashboardChartSlice[];
    };
    urnPipeline: UrnPipelineStep[];
    categoryCertified: CategoryCertifiedRow[];
    statusCounts: ProductStatusCounts;
  };
  charts: DashboardStatsTrendCharts;
};

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function record(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseChartSlices(raw: unknown): DashboardChartSlice[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const r = record(item);
    const key = String(r.key ?? `slice_${idx + 1}`).trim();
    return {
      key,
      label: String(r.label ?? key).trim() || key,
      count: num(r.count),
    };
  });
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

function parseCertifiedTotals(raw: unknown): CertifiedVsUncertifiedTotals {
  const o = record(raw);
  return {
    totalProducts: num(o.totalProducts),
    certifiedProducts: num(o.certifiedProducts),
    uncertifiedProducts: num(o.uncertifiedProducts),
  };
}

function parseUrnPipeline(raw: unknown): UrnPipelineStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      const r = record(item);
      const key = String(r.key ?? `step_${idx + 1}`).trim();
      return {
        key,
        label: String(r.label ?? key).trim() || key,
        order: num(r.order) || idx + 1,
        count: num(r.count),
      };
    })
    .sort((a, b) => a.order - b.order);
}

function parseCategoryCertified(raw: unknown): CategoryCertifiedRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const r = record(item);
      const name = String(r.name ?? "").trim();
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

function parseTrendCharts(chartsRaw: Record<string, unknown>): DashboardStatsTrendCharts {
  const monthlySubmissions = Array.isArray(chartsRaw.monthlySubmissions)
    ? chartsRaw.monthlySubmissions.map((row) => {
        const r = record(row);
        return { month: String(r.month ?? ""), count: num(r.count) };
      })
    : [];

  const monthlyCertified = Array.isArray(chartsRaw.monthlyCertified)
    ? chartsRaw.monthlyCertified.map((row) => {
        const r = record(row);
        return {
          month: String(r.month ?? ""),
          certified: num(r.certified),
          uncertified: num(r.uncertified),
        };
      })
    : [];

  const onlineOffline = Array.isArray(chartsRaw.onlineOffline)
    ? chartsRaw.onlineOffline.map((row) => {
        const r = record(row);
        return {
          month: String(r.month ?? ""),
          online: num(r.online),
          offline: num(r.offline),
        };
      })
    : [];

  return { monthlySubmissions, monthlyCertified, onlineOffline };
}

const EMPTY_STATS: DashboardStats = {
  appliedFilters: {},
  products: {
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
    certifiedVsUncertified: {
      totals: { totalProducts: 0, certifiedProducts: 0, uncertifiedProducts: 0 },
      chart: [],
    },
    urnPipeline: [],
    categoryCertified: [],
    statusCounts: {
      pending: 0,
      approved: 0,
      certified: 0,
      rejected: 0,
      expired: 0,
      total: 0,
    },
  },
  charts: {
    monthlySubmissions: [],
    monthlyCertified: [],
    onlineOffline: [],
  },
};

export function parseDashboardStatsResponse(raw: unknown): DashboardStats {
  const root = record(raw);
  const data = record(root.data ?? root);
  if (!Object.keys(data).length) return { ...EMPTY_STATS };

  const productsRaw = record(data.products);
  const chartsRaw = record(data.charts);

  const statusBreakdownRaw = record(productsRaw.statusBreakdown);
  const certifiedRaw = record(productsRaw.certifiedVsUncertified);

  return {
    appliedFilters: (data.appliedFilters as DashboardStats["appliedFilters"]) ?? {},
    products: {
      statusBreakdown: {
        totals: parseStatusTotals(statusBreakdownRaw.totals),
        chart: parseChartSlices(statusBreakdownRaw.chart),
      },
      certifiedVsUncertified: {
        totals: parseCertifiedTotals(certifiedRaw.totals),
        chart: parseChartSlices(certifiedRaw.chart),
      },
      urnPipeline: parseUrnPipeline(productsRaw.urnPipeline),
      categoryCertified: parseCategoryCertified(productsRaw.categoryCertified),
      statusCounts: parseStatusCounts(productsRaw.statusCounts),
    },
    charts: parseTrendCharts(chartsRaw),
  };
}

export function buildDashboardStatsParams(
  scope: DashboardProductScopeFilters,
  trends?: DashboardTrendFilters
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (scope.categoryId) params.categoryId = scope.categoryId;
  if (scope.region) params.region = scope.region;
  if (scope.productStatus) params.productStatus = scope.productStatus;

  if (trends?.period) params.period = trends.period;
  if (trends?.year != null) params.year = trends.year;
  if (trends?.month != null) params.month = trends.month;
  if (trends?.quarter != null) params.quarter = trends.quarter;
  if (trends?.granularity) params.granularity = trends.granularity;

  return params;
}

export async function fetchDashboardStats(
  scope: DashboardProductScopeFilters,
  trends?: DashboardTrendFilters
): Promise<DashboardStats> {
  const params = buildDashboardStatsParams(scope, trends);
  const { data } = await api.get<unknown>("/admin/dashboard/stats", { params });
  return parseDashboardStatsResponse(data);
}
