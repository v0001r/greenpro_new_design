import { api } from "@/lib/api";

export type DashboardFilterOption = {
  value: string;
  label: string;
};

export type DashboardFiltersCatalog = {
  periods: DashboardFilterOption[];
  years: DashboardFilterOption[];
  months: DashboardFilterOption[];
  quarters: DashboardFilterOption[];
  granularities: DashboardFilterOption[];
  regions: DashboardFilterOption[];
  productStatuses: DashboardFilterOption[];
  categories: DashboardFilterOption[];
};

export const EMPTY_DASHBOARD_FILTERS_CATALOG: DashboardFiltersCatalog = {
  periods: [],
  years: [],
  months: [],
  quarters: [],
  granularities: [],
  regions: [],
  productStatuses: [],
  categories: [],
};

function record(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseOptions(raw: unknown): DashboardFilterOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (item == null) return null;
      if (typeof item === "string" || typeof item === "number") {
        const value = String(item);
        return { value, label: value };
      }
      const o = record(item);
      const value = String(o.value ?? o.id ?? o.key ?? "").trim();
      if (!value) return null;
      const label = String(o.label ?? o.name ?? value).trim() || value;
      return { value, label };
    })
    .filter((x): x is DashboardFilterOption => !!x);
}

function pickOptions(payload: Record<string, unknown>, keys: string[]): DashboardFilterOption[] {
  for (const key of keys) {
    const hit = parseOptions(payload[key]);
    if (hit.length) return hit;
  }
  return [];
}

export function parseDashboardFiltersResponse(raw: unknown): DashboardFiltersCatalog {
  const root = record(raw);
  const payload = record(root.data ?? root);

  return {
    periods: pickOptions(payload, ["periods", "period"]),
    years: pickOptions(payload, ["years", "year"]),
    months: pickOptions(payload, ["months", "month"]),
    quarters: pickOptions(payload, ["quarters", "quarter"]),
    granularities: pickOptions(payload, ["granularities", "granularity"]),
    regions: pickOptions(payload, ["regions", "region"]),
    productStatuses: pickOptions(payload, ["productStatuses", "productStatus", "product_statuses"]),
    categories: pickOptions(payload, ["categories", "category"]),
  };
}

export async function fetchDashboardFiltersCatalog(): Promise<DashboardFiltersCatalog> {
  try {
    const { data } = await api.get<unknown>("/admin/dashboard/filters");
    const parsed = parseDashboardFiltersResponse(data);
    const hasAny = Object.values(parsed).some((arr) => arr.length > 0);
    return hasAny ? parsed : EMPTY_DASHBOARD_FILTERS_CATALOG;
  } catch {
    return EMPTY_DASHBOARD_FILTERS_CATALOG;
  }
}

/** Defaults when the filters API is empty or unavailable. */
export const FALLBACK_DASHBOARD_FILTERS: DashboardFiltersCatalog = {
  periods: [
    { value: "this_week", label: "This Week" },
    { value: "this_month", label: "This Month" },
    { value: "this_quarter", label: "This Quarter" },
    { value: "this_year", label: "This Year" },
  ],
  years: [
    { value: "all", label: "All Years" },
    { value: "2026", label: "2026" },
    { value: "2025", label: "2025" },
    { value: "2024", label: "2024" },
  ],
  months: [
    { value: "all", label: "All Months" },
    { value: "1", label: "Jan" },
    { value: "2", label: "Feb" },
    { value: "3", label: "Mar" },
    { value: "4", label: "Apr" },
    { value: "5", label: "May" },
    { value: "6", label: "Jun" },
    { value: "7", label: "Jul" },
    { value: "8", label: "Aug" },
    { value: "9", label: "Sep" },
    { value: "10", label: "Oct" },
    { value: "11", label: "Nov" },
    { value: "12", label: "Dec" },
  ],
  quarters: [
    { value: "all", label: "All Quarters" },
    { value: "1", label: "Q1" },
    { value: "2", label: "Q2" },
    { value: "3", label: "Q3" },
    { value: "4", label: "Q4" },
  ],
  granularities: [
    { value: "monthly", label: "Monthly" },
    { value: "weekly", label: "Weekly" },
    { value: "quarterly", label: "Quarterly" },
  ],
  regions: [
    { value: "all", label: "All Regions" },
    { value: "north", label: "North" },
    { value: "south", label: "South" },
    { value: "east", label: "East" },
    { value: "west", label: "West" },
  ],
  productStatuses: [
    { value: "all", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "pending", label: "Pending" },
    { value: "completed", label: "Completed" },
    { value: "overdue", label: "Overdue" },
  ],
  categories: [{ value: "", label: "All Categories" }],
};

function normalizeFiltersCatalog(input: unknown): DashboardFiltersCatalog {
  if (input == null || typeof input !== "object") {
    return { ...EMPTY_DASHBOARD_FILTERS_CATALOG };
  }
  const o = input as Partial<DashboardFiltersCatalog>;
  return {
    periods: Array.isArray(o.periods) ? o.periods : [],
    years: Array.isArray(o.years) ? o.years : [],
    months: Array.isArray(o.months) ? o.months : [],
    quarters: Array.isArray(o.quarters) ? o.quarters : [],
    granularities: Array.isArray(o.granularities) ? o.granularities : [],
    regions: Array.isArray(o.regions) ? o.regions : [],
    productStatuses: Array.isArray(o.productStatuses) ? o.productStatuses : [],
    categories: Array.isArray(o.categories) ? o.categories : [],
  };
}

export function mergeFiltersCatalog(
  api?: DashboardFiltersCatalog | null
): DashboardFiltersCatalog {
  const src = normalizeFiltersCatalog(api);
  return {
    periods: src.periods.length ? src.periods : FALLBACK_DASHBOARD_FILTERS.periods,
    years: src.years.length ? src.years : FALLBACK_DASHBOARD_FILTERS.years,
    months: src.months.length ? src.months : FALLBACK_DASHBOARD_FILTERS.months,
    quarters: src.quarters.length ? src.quarters : FALLBACK_DASHBOARD_FILTERS.quarters,
    granularities: src.granularities.length
      ? src.granularities
      : FALLBACK_DASHBOARD_FILTERS.granularities,
    regions: src.regions.length ? src.regions : FALLBACK_DASHBOARD_FILTERS.regions,
    productStatuses: src.productStatuses.length
      ? src.productStatuses
      : FALLBACK_DASHBOARD_FILTERS.productStatuses,
    categories: src.categories.length ? src.categories : FALLBACK_DASHBOARD_FILTERS.categories,
  };
}
