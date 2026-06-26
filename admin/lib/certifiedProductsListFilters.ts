import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";
import { api } from "@/lib/api";
import { mirrorAdminProductsFilterKeysForApi } from "@/lib/adminProductsListFilters";
import type { UncertifiedManufacturer } from "@/lib/adminProductsList";
import { normalizeValidTillMonthFilter, validTillToMonthYear } from "@/lib/validTillDateInput";

export type CertifiedListFilters = {
  categoryIds: string[];
  countryId: string;
  state: string;
  city: string;
  manufacturerIds: string[];
  /** HTML month input value (`YYYY-MM`). */
  validTillDate: string;
};

export const EMPTY_CERTIFIED_LIST_FILTERS: CertifiedListFilters = {
  categoryIds: [],
  countryId: "",
  state: "",
  city: "",
  manufacturerIds: [],
  validTillDate: "",
};

export type CertifiedFilterOptionsData = {
  categoryOptions: MultiSelectFilterOption[];
  manufacturerOptions: MultiSelectFilterOption[];
};

function parseCsvParam(value: string | null): string[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseCertifiedFiltersFromSearchParams(
  params: URLSearchParams
): CertifiedListFilters {
  return {
    categoryIds: parseCsvParam(params.get("categoryIds")),
    countryId: params.get("countryId")?.trim() || "",
    state:
      params.get("state")?.trim() ||
      parseCsvParam(params.get("stateIds"))[0] ||
      "",
    city:
      params.get("city")?.trim() ||
      parseCsvParam(params.get("cities"))[0] ||
      "",
    manufacturerIds: parseCsvParam(params.get("manufacturerIds")),
    validTillDate: normalizeValidTillMonthFilter(params.get("validTillDate") ?? undefined),
  };
}

export function serializeCertifiedFiltersToSearchParams(
  filters: CertifiedListFilters,
  params: URLSearchParams
): void {
  if (filters.categoryIds.length) params.set("categoryIds", filters.categoryIds.join(","));
  if (filters.countryId) params.set("countryId", filters.countryId);
  if (filters.state.trim()) params.set("state", filters.state.trim());
  if (filters.city.trim()) params.set("city", filters.city.trim());
  if (filters.manufacturerIds.length) params.set("manufacturerIds", filters.manufacturerIds.join(","));
  if (filters.validTillDate.trim()) {
    params.set("validTillDate", normalizeValidTillMonthFilter(filters.validTillDate));
  }
}

export function hasActiveCertifiedFilters(filters: CertifiedListFilters): boolean {
  return (
    filters.categoryIds.length > 0 ||
    Boolean(filters.countryId) ||
    Boolean(filters.state.trim()) ||
    Boolean(filters.city.trim()) ||
    filters.manufacturerIds.length > 0 ||
    Boolean(filters.validTillDate.trim())
  );
}

export function buildCertifiedListPayload(
  filters: CertifiedListFilters,
  page: number,
  limit: number,
  search?: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    status: [2],
    page,
    limit,
    groupBy: "manufacturer",
    sortBy: "createdAt",
    sortOrder: "desc",
  };
  if (filters.categoryIds.length) payload.categoryIds = filters.categoryIds;
  if (filters.countryId) payload.countryId = filters.countryId;
  const state = filters.state.trim();
  if (state) payload.state = state;
  const city = filters.city.trim();
  if (city) payload.city = city;
  if (filters.manufacturerIds.length) payload.manufacturerIds = filters.manufacturerIds;
  const validTillMonth = normalizeValidTillMonthFilter(filters.validTillDate);
  if (validTillMonth) {
    payload.validTillDate = validTillMonth;
    payload.validtillDate = validTillMonth;
    payload.validTill = validTillMonth;
  }
  const q = search?.trim();
  if (q) payload.search = q;
  mirrorAdminProductsFilterKeysForApi(payload);
  return payload;
}

/** Refine list rows when API omits or mis-handles valid-till month/year filtering. */
export function filterManufacturersByCertifiedValidTillDate(
  manufacturers: UncertifiedManufacturer[],
  validTillMonth: string
): UncertifiedManufacturer[] {
  const target = normalizeValidTillMonthFilter(validTillMonth);
  if (!target) return manufacturers;

  return manufacturers
    .map((mfr) => {
      const urns = mfr.urns
        .map((urn) => {
          const eois = urn.eois.filter(
            (eoi) => validTillToMonthYear(eoi.validTill) === target
          );
          if (!eois.length) return null;
          return { ...urn, eois, totalEoi: eois.length };
        })
        .filter((urn): urn is NonNullable<typeof urn> => urn != null);

      if (!urns.length) return null;
      const totalEois = urns.reduce((sum, urn) => sum + urn.eois.length, 0);
      return {
        ...mfr,
        urns,
        totalUrns: urns.length,
        totalEois,
      };
    })
    .filter((mfr): mfr is NonNullable<typeof mfr> => mfr != null);
}

export async function fetchCertifiedProductsFilterOptions(
  countryId?: string
): Promise<CertifiedFilterOptionsData> {
  const body: Record<string, unknown> = { status: [2] };
  if (countryId?.trim()) body.countryId = countryId.trim();
  const { data } = await api.post<unknown>("/api/admin/products/list/filter-options", body);
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const payload = (root.data ?? root) as Record<string, unknown>;

  const mapOptions = (key: string): MultiSelectFilterOption[] => {
    const rows = payload[key];
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => {
        if (!row || typeof row !== "object") return null;
        const r = row as Record<string, unknown>;
        const value = String(r.value ?? "").trim();
        const label = String(r.label ?? value).trim();
        if (!value) return null;
        return { value, label };
      })
      .filter((r): r is MultiSelectFilterOption => r !== null);
  };

  return {
    categoryOptions: mapOptions("categories"),
    manufacturerOptions: mapOptions("manufacturers"),
  };
}
