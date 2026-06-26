import { api } from "@/lib/api";

export type CertificationTimingParams = {
  categoryId?: string;
  region?: string;
};

export type CertificationTimingStageRow = {
  key: string;
  label: string;
  order: number;
  avgDays: number;
  sampleCount: number;
};

export type CertificationTimingBreakdownRow = {
  key: string;
  label: string;
  order: number;
  avgDays: number;
  sampleCount: number;
};

export type CertificationTimingTimeAtStage = {
  title: string;
  subtitle: string;
  unit: string;
  stages: CertificationTimingStageRow[];
};

export type CertificationTimingAvgTime = {
  title: string;
  subtitle: string;
  unit: string;
  avgDays: number | null;
  sampleCount: number;
  breakdown: CertificationTimingBreakdownRow[];
};

export type CertificationTiming = {
  timeAtStage: CertificationTimingTimeAtStage;
  avgTimeToCertification: CertificationTimingAvgTime;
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

function parseStageRows(raw: unknown): CertificationTimingStageRow[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      const r = record(item);
      const key = str(r.key) || `stage_${idx + 1}`;
      const label = str(r.label ?? r.stage ?? r.name) || key;
      const avgDays = num(r.avgDays ?? r.days ?? r.value);
      if (avgDays <= 0) return null;
      return {
        key,
        label,
        order: num(r.order) || idx + 1,
        avgDays,
        sampleCount: num(r.sampleCount),
      };
    })
    .filter((x): x is CertificationTimingStageRow => !!x)
    .sort((a, b) => a.order - b.order);
}

function parseBreakdownRows(raw: unknown): CertificationTimingBreakdownRow[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      const r = record(item);
      const key = str(r.key) || `phase_${idx + 1}`;
      const label = str(r.label ?? r.name) || key;
      const avgDays = num(r.avgDays ?? r.days ?? r.value);
      if (avgDays <= 0) return null;
      return {
        key,
        label,
        order: num(r.order) || idx + 1,
        avgDays,
        sampleCount: num(r.sampleCount),
      };
    })
    .filter((x): x is CertificationTimingBreakdownRow => !!x)
    .sort((a, b) => a.order - b.order);
}

export const EMPTY_CERTIFICATION_TIMING: CertificationTiming = {
  timeAtStage: {
    title: "Time at Stage",
    subtitle: "Average days spent at each stage",
    unit: "days",
    stages: [],
  },
  avgTimeToCertification: {
    title: "Avg. Time to Certification",
    subtitle: "End-to-end processing duration",
    unit: "days",
    avgDays: null,
    sampleCount: 0,
    breakdown: [],
  },
};

/** Parse certificationTiming from overview, kpi-cards, or certification-timing responses. */
export function parseCertificationTimingResponse(raw: unknown): CertificationTiming {
  const root = record(raw);
  const data = record(root.data ?? root);
  const timing = record(data.certificationTiming ?? data);

  if (!Object.keys(timing).length) {
    return { ...EMPTY_CERTIFICATION_TIMING };
  }

  const timeAtStageRaw = record(timing.timeAtStage);
  const avgRaw = record(timing.avgTimeToCertification);

  const stages = parseStageRows(timeAtStageRaw.stages);
  const breakdown = parseBreakdownRows(avgRaw.breakdown);
  const avgDaysValue = num(avgRaw.avgDays);
  const avgDays = avgDaysValue > 0 ? avgDaysValue : null;

  return {
    timeAtStage: {
      title: str(timeAtStageRaw.title) || EMPTY_CERTIFICATION_TIMING.timeAtStage.title,
      subtitle: str(timeAtStageRaw.subtitle) || EMPTY_CERTIFICATION_TIMING.timeAtStage.subtitle,
      unit: str(timeAtStageRaw.unit) || "days",
      stages,
    },
    avgTimeToCertification: {
      title: str(avgRaw.title) || EMPTY_CERTIFICATION_TIMING.avgTimeToCertification.title,
      subtitle: str(avgRaw.subtitle) || EMPTY_CERTIFICATION_TIMING.avgTimeToCertification.subtitle,
      unit: str(avgRaw.unit) || "days",
      avgDays,
      sampleCount: num(avgRaw.sampleCount),
      breakdown,
    },
  };
}

export async function fetchCertificationTiming(
  params?: CertificationTimingParams
): Promise<CertificationTiming> {
  const query: Record<string, string> = {};
  if (params?.categoryId?.trim()) query.categoryId = params.categoryId.trim();
  if (params?.region?.trim()) query.region = params.region.trim();

  const { data } = await api.get<unknown>("/admin/dashboard/certification-timing", {
    params: query,
  });
  return parseCertificationTimingResponse(data);
}
