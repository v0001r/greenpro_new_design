import type { DashboardKpiCards } from "@/lib/adminDashboardKpiCardsApi";
import type { ProductStatusCounts, UrnPipelineStep } from "@/lib/adminDashboardStats";

export const CERTIFICATION_FUNNEL_COLORS = [
  "#27AE60",
  "#2ECC71",
  "#58D68D",
  "#3498DB",
  "#5DADE2",
  "#85C1E9",
  "#BB8FCE",
  "#27AE60",
] as const;

export const CERTIFICATION_FUNNEL_STAGE_LABELS = [
  "Profile Registered",
  "Documents Uploaded",
  "EOI Submitted",
  "Payment Confirmed",
  "Technical Review",
  "Verification Complete",
  "Final Review",
  "Certified",
] as const;

export type CertificationFunnelStage = {
  stage: string;
  count: number;
  color: string;
};

export type CertificationFunnelMetrics = {
  conversion: number;
  avgDays: number | null;
};

export type CertificationFunnelWidget = {
  stages: CertificationFunnelStage[];
  metrics: CertificationFunnelMetrics;
};

export type BuildCertificationFunnelOptions = {
  successRatePercent?: number | null;
  extraMetrics?: Record<string, unknown>;
  kpiCards?: DashboardKpiCards;
  statusCounts?: ProductStatusCounts;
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

function mergeMetrics(...sources: Array<Record<string, unknown> | undefined>): Record<string, unknown> {
  return Object.assign({}, ...sources.filter(Boolean));
}

function hasFunnelPayload(raw: unknown): boolean {
  if (raw == null) return false;
  if (Array.isArray(raw)) return raw.length > 0;
  return Object.keys(record(raw)).length > 0;
}

/** Resolve certification funnel payload from common overview API shapes. */
export function resolveCertificationFunnelRaw(
  data: Record<string, unknown>,
  chartsRaw: Record<string, unknown>,
  productsRaw: Record<string, unknown>
): unknown {
  const candidates = [
    productsRaw.certificationFunnel,
    productsRaw.certification_funnel,
    productsRaw.funnel,
    chartsRaw.certificationFunnel,
    chartsRaw.certification_funnel,
    chartsRaw.funnel,
    data.certificationFunnel,
    data.certification_funnel,
    data.funnel,
  ];

  for (const candidate of candidates) {
    if (hasFunnelPayload(candidate)) return candidate;
  }

  return null;
}

function normalizeFunnelInput(raw: unknown): {
  stagesRaw: unknown;
  metricsRaw: Record<string, unknown>;
} {
  if (Array.isArray(raw)) {
    return { stagesRaw: raw, metricsRaw: {} };
  }

  const funnel = record(raw);
  const nested = record(funnel.data);
  const nestedMetrics = record(funnel.metrics);
  const hasNestedMetrics = Object.keys(nestedMetrics).length > 0;

  const stagesRaw =
    funnel.stages ??
    funnel.steps ??
    funnel.chart ??
    funnel.items ??
    nested.stages ??
    nested.steps ??
    nested.chart ??
    nested.items;

  const metricsRaw = mergeMetrics(
    hasNestedMetrics ? nestedMetrics : {},
    record(funnel.totals),
    record(nested.metrics),
    record(nested.totals),
    hasNestedMetrics ? {} : funnel
  );

  return { stagesRaw, metricsRaw };
}

function parseFunnelStages(raw: unknown): CertificationFunnelStage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      const r = record(item);
      const stage = str(r.stage ?? r.label ?? r.name ?? r.key);
      if (!stage) return null;
      const color = str(r.color) || CERTIFICATION_FUNNEL_COLORS[idx % CERTIFICATION_FUNNEL_COLORS.length];
      return { stage, count: num(r.count ?? r.value), color };
    })
    .filter((x): x is CertificationFunnelStage => !!x);
}

function computeConversion(stages: CertificationFunnelStage[]): number {
  const top = stages[0]?.count ?? 0;
  const bottom = stages[stages.length - 1]?.count ?? 0;
  if (top <= 0) return 0;
  return Math.round((bottom / top) * 100);
}

const AVG_DAYS_KEYS = [
  "avgDays",
  "avgTimeToCertification",
  "averageDays",
  "avgTimeToCertificationDays",
  "avgCertificationDays",
  "averageTimeToCertification",
  "avgProcessingDays",
] as const;

function parseAvgDays(...sources: Record<string, unknown>[]): number | null {
  for (const metricsRaw of sources) {
    for (const key of AVG_DAYS_KEYS) {
      const value = metricsRaw[key];
      if (value == null || value === "") continue;
      const n = num(value);
      if (n > 0) return n;
    }
  }
  return null;
}

/** Hub-style 8-stage funnel from overview KPI + product counts when explicit funnel is absent. */
export function buildCertificationFunnelFromOverviewContext(
  options: BuildCertificationFunnelOptions
): CertificationFunnelStage[] {
  const kpi = options.kpiCards;
  const status = options.statusCounts;
  if (!kpi && !status) return [];

  const manufacturers = kpi?.activeManufacturers;
  const certifiedProducts = kpi?.certifiedProducts;
  const pendingApplications = kpi?.pendingApplications;
  const transactions = kpi?.transactions;

  const profileRegistered = num(
    manufacturers?.subMetrics.registered ?? manufacturers?.value
  );
  const documentsUploaded = num(
    certifiedProducts?.subMetrics.totalRecords ??
      status?.total ??
      manufacturers?.subMetrics.registered ??
      manufacturers?.value
  );
  const eoiSubmitted = num(
    pendingApplications?.subMetrics.eois ?? pendingApplications?.value
  );
  const paymentConfirmed = num(transactions?.subMetrics.paid);
  const technicalReview = num(status?.pending);
  const verificationComplete = num(status?.approved);
  const certified = num(status?.certified ?? certifiedProducts?.value);
  const finalReview = num(status?.approved) + certified;

  const counts = [
    profileRegistered,
    documentsUploaded,
    eoiSubmitted,
    paymentConfirmed,
    technicalReview,
    verificationComplete,
    finalReview,
    certified,
  ];

  if (!counts.some((count) => count > 0)) return [];

  return CERTIFICATION_FUNNEL_STAGE_LABELS.map((stage, idx) => ({
    stage,
    count: counts[idx] ?? 0,
    color: CERTIFICATION_FUNNEL_COLORS[idx % CERTIFICATION_FUNNEL_COLORS.length],
  }));
}

export function buildCertificationFunnelWidget(
  funnelRaw: unknown,
  _urnPipeline: UrnPipelineStep[],
  options?: BuildCertificationFunnelOptions
): CertificationFunnelWidget {
  const { stagesRaw, metricsRaw: funnelMetrics } = normalizeFunnelInput(funnelRaw ?? {});
  const metricsRaw = mergeMetrics(funnelMetrics, options?.extraMetrics);

  const explicitStages = parseFunnelStages(stagesRaw);
  const overviewStages = explicitStages.length
    ? []
    : buildCertificationFunnelFromOverviewContext(options ?? {});

  const stages =
    explicitStages.length > 0
      ? explicitStages
      : overviewStages.length > 0
        ? overviewStages
        : [];

  const apiConversion = num(metricsRaw.conversion ?? metricsRaw.avgConversion);
  const computedConversion = computeConversion(stages);
  const kpiConversion =
    options?.successRatePercent != null && options.successRatePercent > 0
      ? Math.round(options.successRatePercent)
      : 0;

  const conversion =
    apiConversion > 0
      ? Math.round(apiConversion)
      : computedConversion > 0
        ? computedConversion
        : kpiConversion;

  return {
    stages,
    metrics: {
      conversion,
      avgDays: parseAvgDays(metricsRaw),
    },
  };
}

export function parseUrnPipelinePayload(raw: unknown): {
  steps: UrnPipelineStep[];
  metrics: Record<string, unknown>;
} {
  const stepsRaw = Array.isArray(raw)
    ? raw
    : Array.isArray(record(raw).steps)
      ? (record(raw).steps as unknown[])
      : Array.isArray(record(raw).stages)
        ? (record(raw).stages as unknown[])
        : [];

  const container = record(raw);
  const metrics = mergeMetrics(record(container.metrics), record(container.totals));

  const steps = stepsRaw
    .map((item, idx) => {
      const r = record(item);
      const key = str(r.key) || `step_${idx + 1}`;
      return {
        key,
        label: str(r.label ?? r.stage ?? r.name) || key,
        order: num(r.order) || idx + 1,
        count: num(r.count),
      };
    })
    .sort((a, b) => a.order - b.order);

  return { steps, metrics };
}
