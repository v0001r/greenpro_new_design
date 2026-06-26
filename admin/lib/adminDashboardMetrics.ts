import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";
import { listManufacturers } from "@/lib/manufacturerApi";

export interface DashboardVisibleSections {
  manufacturers: boolean;
  products: boolean;
  certification: boolean;
}

export type DashboardChartSlice = {
  key: string;
  label: string;
  count: number;
};

export type DashboardBreakdownChart = {
  totals?: Record<string, number>;
  chart: DashboardChartSlice[];
};

export type UrnPipelineStep = {
  key: string;
  label: string;
  count: number;
};

export type UrnPipelineChart = {
  steps: UrnPipelineStep[];
  totals?: {
    inPipeline?: number;
    certified?: number;
  };
};

export type CategoryCertifiedRow = {
  name: string;
  certifiedProducts: number;
};

/** Chart payloads from GET /admin/dashboard/metrics (data.charts.*). */
export interface AdminDashboardChartsPayload {
  productStatusBreakdown?: DashboardBreakdownChart;
  certifiedVsUncertified?: DashboardBreakdownChart;
  urnPipeline?: UrnPipelineChart;
  categoryCertified?: CategoryCertifiedRow[];
  /** @deprecated Legacy shapes — prefer charts.* above */
  categoryDistribution?: Array<{ name: string; products: number; sales?: number }>;
  monthlyCertified?: Array<{ month: string; certified: number; uncertified: number }>;
  monthlySubmissions?: Array<{ month: string; count: number }>;
  onlineOffline?: Array<{ month: string; online: number; offline: number }>;
}

export interface AdminDashboardMetrics {
  visibleSections: DashboardVisibleSections;
  charts: AdminDashboardChartsPayload;
  totalManufacturers: number;
  manufacturers: {
    verified: number;
    unverified: number;
    inactivePending: number;
    /** Verified + vendor_status active (1). */
    verifiedActive: number;
    /** Verified + vendor_status inactive (0). */
    verifiedInactive: number;
  };
  productSubmissions: { total: number; totalUrns: number };
  certificationProgress: {
    byProductStatus: {
      pending: number;
      approved: number;
      certified: number;
      rejected: number;
      expired: number;
    };
    byUrnStatus: Array<{ status: number; label: string; count: number }>;
    summary: {
      certifiedProducts: number;
      inCertificationPipeline: number;
      proposalPending: number;
      certificatePublished: number;
    };
  };
}

const DEFAULT_VISIBLE_SECTIONS: DashboardVisibleSections = {
  manufacturers: true,
  products: true,
  certification: true,
};

const EMPTY_METRICS: AdminDashboardMetrics = {
  visibleSections: { ...DEFAULT_VISIBLE_SECTIONS },
  charts: {},
  totalManufacturers: 0,
  manufacturers: {
    verified: 0,
    unverified: 0,
    inactivePending: 0,
    verifiedActive: 0,
    verifiedInactive: 0,
  },
  productSubmissions: { total: 0, totalUrns: 0 },
  certificationProgress: {
    byProductStatus: {
      pending: 0,
      approved: 0,
      certified: 0,
      rejected: 0,
      expired: 0,
    },
    byUrnStatus: [],
    summary: {
      certifiedProducts: 0,
      inCertificationPipeline: 0,
      proposalPending: 0,
      certificatePublished: 0,
    },
  },
};

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function record(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/**
 * Backend metrics map manufacturerStatus 0 → inactivePending; admin "Unverified" list uses status 0.
 * Status 2 may be returned as unverified — prefer status-0 count for the Unverified UI label.
 * If the unverified grid excludes rows until `vendorPortalEmailVerified`, backend should expose
 * matching counts here; otherwise dashboard "unverified" may exceed the grid.
 */
/** Returns null when the API omits section flags (caller may apply legacy or RBAC defaults). */
export function parseVisibleSections(v: unknown): DashboardVisibleSections | null {
  const r = record(v);
  const hasExplicit =
    "manufacturers" in r || "products" in r || "certification" in r;
  if (!hasExplicit) {
    return null;
  }
  return {
    manufacturers: Boolean(r.manufacturers),
    products: Boolean(r.products),
    certification: Boolean(r.certification),
  };
}

const ALL_VISIBLE_SECTIONS: DashboardVisibleSections = {
  manufacturers: true,
  products: true,
  certification: true,
};

/** Intersect API section flags with staff RBAC; unrestricted users keep API or full access. */
export function mergeDashboardVisibleSections(
  api: DashboardVisibleSections | null | undefined,
  client: DashboardVisibleSections | null | undefined,
  options?: { unrestrictedFallback?: boolean }
): DashboardVisibleSections {
  if (client) {
    if (!api) return client;
    return {
      manufacturers: api.manufacturers && client.manufacturers,
      products: api.products && client.products,
      certification: api.certification && client.certification,
    };
  }
  if (api) return api;
  return options?.unrestrictedFallback !== false
    ? { ...ALL_VISIBLE_SECTIONS }
    : { manufacturers: false, products: false, certification: false };
}

export function hasAnyVisibleDashboardSection(sections: DashboardVisibleSections): boolean {
  return sections.manufacturers || sections.products || sections.certification;
}

export function parseManufacturersBlock(m: Record<string, unknown>): AdminDashboardMetrics["manufacturers"] {
  const verified = num(m.verified ?? m.verifiedCount ?? m.status1);
  const status0 = num(
    m.inactivePending ?? m.inactive_pending ?? m.status0 ?? m.pending
  );
  const status2 = num(m.unverified ?? m.un_verified ?? m.status2);
  const unverified = status0 > 0 ? status0 : status2;
  const inactivePending = status2 > 0 ? status2 : 0;
  const verifiedActive = num(
    m.verifiedActive ?? m.verified_active ?? m.activeVerified ?? m.active_verified
  );
  const verifiedInactive = num(
    m.verifiedInactive ??
      m.verified_inactive ??
      m.inactiveVerified ??
      m.inactive_verified
  );
  return { verified, unverified, inactivePending, verifiedActive, verifiedInactive };
}

function unwrapPayload(data: unknown): Record<string, unknown> {
  const root = record(data);
  const inner = record(root.data);
  if (
    "totalManufacturers" in inner ||
    "manufacturers" in inner ||
    "productSubmissions" in inner ||
    "certificationProgress" in inner
  ) {
    return inner;
  }
  if (
    "totalManufacturers" in root ||
    "manufacturers" in root ||
    "productSubmissions" in root ||
    "certificationProgress" in root
  ) {
    return root;
  }
  return inner.data ? record(inner.data) : inner;
}

export function parseAdminDashboardMetricsResponse(data: unknown): AdminDashboardMetrics {
  const payload = unwrapPayload(data);
  if (!Object.keys(payload).length) return { ...EMPTY_METRICS };

  const manufacturers = parseManufacturersBlock(record(payload.manufacturers));
  const productSubmissions = record(payload.productSubmissions);
  const certificationProgress = record(payload.certificationProgress);
  const byProductStatus = record(certificationProgress.byProductStatus);
  const summary = record(certificationProgress.summary);

  const byUrnStatusRaw = Array.isArray(certificationProgress.byUrnStatus)
    ? certificationProgress.byUrnStatus
    : [];

  const chartsRaw = record(payload.charts);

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

  function parseBreakdownChart(raw: unknown): DashboardBreakdownChart | undefined {
    const o = record(raw);
    if (!Object.keys(o).length) return undefined;
    const chart = parseChartSlices(o.chart);
    const totalsRaw = record(o.totals);
    const totals: Record<string, number> = {};
    for (const [k, v] of Object.entries(totalsRaw)) {
      totals[k] = num(v);
    }
    if (!chart.length && !Object.keys(totals).length) return undefined;
    return {
      chart,
      ...(Object.keys(totals).length ? { totals } : {}),
    };
  }

  function parseUrnPipeline(raw: unknown): UrnPipelineChart | undefined {
    const o = record(raw);
    const stepsRaw = Array.isArray(o.steps) ? o.steps : Array.isArray(raw) ? raw : [];
    const steps = stepsRaw.map((item, idx) => {
      const r = record(item);
      const key = String(r.key ?? `step_${idx + 1}`).trim();
      return {
        key,
        label: String(r.label ?? key).trim() || key,
        count: num(r.count),
      };
    });
    const totalsRaw = record(o.totals);
    const inPipeline = num(totalsRaw.inPipeline);
    const certified = num(totalsRaw.certified);
    if (!steps.length && !inPipeline && !certified) return undefined;
    return {
      steps,
      ...(inPipeline || certified
        ? {
            totals: {
              ...(inPipeline ? { inPipeline } : {}),
              ...(certified ? { certified } : {}),
            },
          }
        : {}),
    };
  }

  function parseCategoryCertified(raw: unknown): CategoryCertifiedRow[] | undefined {
    if (!Array.isArray(raw)) return undefined;
    const rows = raw
      .map((item) => {
        const r = record(item);
        const name = String(r.name ?? "").trim();
        if (!name) return null;
        return {
          name,
          certifiedProducts: num(r.certifiedProducts ?? r.certified ?? r.count),
        };
      })
      .filter((x): x is CategoryCertifiedRow => !!x);
    return rows.length ? rows : undefined;
  }

  return {
    visibleSections:
      parseVisibleSections(payload.visibleSections) ?? { ...ALL_VISIBLE_SECTIONS },
    charts: {
      productStatusBreakdown: parseBreakdownChart(chartsRaw.productStatusBreakdown),
      certifiedVsUncertified: parseBreakdownChart(chartsRaw.certifiedVsUncertified),
      urnPipeline: parseUrnPipeline(chartsRaw.urnPipeline),
      categoryCertified: parseCategoryCertified(chartsRaw.categoryCertified),
      categoryDistribution: Array.isArray(chartsRaw.categoryDistribution)
        ? chartsRaw.categoryDistribution.map((row) => {
            const r = record(row);
            return {
              name: String(r.name ?? ""),
              products: num(r.products),
              sales: r.sales != null ? num(r.sales) : undefined,
            };
          })
        : undefined,
      monthlyCertified: Array.isArray(chartsRaw.monthlyCertified)
        ? chartsRaw.monthlyCertified.map((row) => {
            const r = record(row);
            return {
              month: String(r.month ?? ""),
              certified: num(r.certified),
              uncertified: num(r.uncertified),
            };
          })
        : undefined,
      monthlySubmissions: Array.isArray(chartsRaw.monthlySubmissions)
        ? chartsRaw.monthlySubmissions.map((row) => {
            const r = record(row);
            return { month: String(r.month ?? ""), count: num(r.count) };
          })
        : undefined,
      onlineOffline: Array.isArray(chartsRaw.onlineOffline)
        ? chartsRaw.onlineOffline.map((row) => {
            const r = record(row);
            return {
              month: String(r.month ?? ""),
              online: num(r.online),
              offline: num(r.offline),
            };
          })
        : undefined,
    },
    totalManufacturers: num(payload.totalManufacturers),
    manufacturers,
    productSubmissions: {
      total: num(productSubmissions.total),
      totalUrns: num(productSubmissions.totalUrns),
    },
    certificationProgress: {
      byProductStatus: {
        pending: num(byProductStatus.pending),
        approved: num(byProductStatus.approved),
        certified: num(byProductStatus.certified),
        rejected: num(byProductStatus.rejected),
        expired: num(byProductStatus.expired),
      },
      byUrnStatus: byUrnStatusRaw.map((row) => {
        const r = record(row);
        return {
          status: num(r.status),
          label: String(r.label ?? "").trim() || `Status ${num(r.status)}`,
          count: num(r.count),
        };
      }),
      summary: {
        certifiedProducts: num(summary.certifiedProducts),
        inCertificationPipeline: num(summary.inCertificationPipeline),
        proposalPending: num(summary.proposalPending),
        certificatePublished: num(summary.certificatePublished),
      },
    },
  };
}

/**
 * Verified active/inactive counts from GET /api/manufacturers (same source as the
 * Verified Manufacturers table). Always overwrites metrics API values — the
 * dashboard metrics payload often under-counts inactive vendors.
 */
export async function enrichManufacturerVendorStatusCounts(
  metrics: AdminDashboardMetrics
): Promise<AdminDashboardMetrics> {
  const { manufacturers: m } = metrics;
  if (m.verified <= 0) {
    return metrics;
  }
  try {
    const [activeRes, inactiveRes] = await Promise.all([
      listManufacturers({ page: 1, limit: 1, scope: "verified", status: "active" }),
      listManufacturers({ page: 1, limit: 1, scope: "verified", status: "inactive" }),
    ]);
    return {
      ...metrics,
      manufacturers: {
        ...m,
        verifiedActive: activeRes.total,
        verifiedInactive: inactiveRes.total,
      },
    };
  } catch {
    return metrics;
  }
}

/** Legacy KPI panels — pass scope filters only (no period/year/month/quarter). */
export async function fetchAdminDashboardMetrics(
  filters?: Pick<
    AdminDashboardFilters,
    "categoryId" | "region" | "productStatus"
  >
): Promise<AdminDashboardMetrics> {
  const params: Record<string, string | number> = {};
  if (filters?.categoryId) params.categoryId = filters.categoryId;
  if (filters?.region) params.region = filters.region;
  if (filters?.productStatus) params.productStatus = filters.productStatus;
  const { data } = await api.get("/admin/dashboard/metrics", { params });
  const parsed = parseAdminDashboardMetricsResponse(data);
  if (!parsed.visibleSections.manufacturers) {
    return parsed;
  }
  return enrichManufacturerVendorStatusCounts(parsed);
}
