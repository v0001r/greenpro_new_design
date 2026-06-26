import { api } from "@/lib/api";
import {
  adminDashboardFiltersToParams,
  type AdminDashboardFilters,
} from "@/lib/adminDashboardFilters";

export type SustainabilityContributionItem = {
  key: string;
  label: string;
  percent: number;
  color: string;
};

export type SustainabilityContributionsWidget = {
  title: string;
  subtitle: string;
  items: SustainabilityContributionItem[];
};

const DEFAULT_ITEM_COLORS: Record<string, string> = {
  energySaved: "#22C55E",
  waterSaved: "#3B82F6",
  recyclability: "#8B5CF6",
  carbonOffset: "#4ADE80",
};

export const EMPTY_SUSTAINABILITY_CONTRIBUTIONS: SustainabilityContributionsWidget = {
  title: "Sustainability Contributions",
  subtitle: "Environmental impact from certified products",
  items: [],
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

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function resolveItemColor(key: string, rawColor: unknown): string {
  const color = str(rawColor);
  if (color) return color;
  return DEFAULT_ITEM_COLORS[key] ?? "#22C55E";
}

function parseItems(raw: unknown): SustainabilityContributionItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      const r = record(item);
      const key = str(r.key) || `metric_${idx + 1}`;
      const label = str(r.label ?? r.name) || key;
      const percent = clampPercent(num(r.percent ?? r.value ?? r.score));
      return {
        key,
        label,
        percent,
        color: resolveItemColor(key, r.color),
      };
    })
    .filter((x) => x.label.length > 0);
}

/** Normalize overview or standalone sustainability-contributions payloads. */
export function parseSustainabilityContributionsResponse(
  raw: unknown
): SustainabilityContributionsWidget {
  const root = record(raw);
  const data = record(root.data ?? root);
  const payload = record(data.sustainabilityContributions ?? data);

  const items = parseItems(payload.items ?? payload.contributions ?? payload.metrics);

  return {
    title: str(payload.title) || EMPTY_SUSTAINABILITY_CONTRIBUTIONS.title,
    subtitle: str(payload.subtitle) || EMPTY_SUSTAINABILITY_CONTRIBUTIONS.subtitle,
    items,
  };
}

export type SustainabilityContributionsParams = Pick<
  AdminDashboardFilters,
  "categoryId" | "region"
>;

export async function fetchSustainabilityContributions(
  filters: SustainabilityContributionsParams = {}
): Promise<SustainabilityContributionsWidget> {
  const params = adminDashboardFiltersToParams(filters);
  const { data } = await api.get<unknown>("/admin/dashboard/sustainability-contributions", {
    params,
  });
  return parseSustainabilityContributionsResponse(data);
}
