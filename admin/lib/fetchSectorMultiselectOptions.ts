import { api } from "@/lib/api";
import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";

type ApiSectorItem = {
  id: number | string;
  sector_id?: number | string;
  name: string;
  sector_name?: string;
  status?: number;
};

function parseSectorListResponse(raw: unknown): ApiSectorItem[] {
  if (raw == null || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  if (o.success === false) return [];
  const data = o.data;
  if (Array.isArray(data)) return data as ApiSectorItem[];
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) return d.items as ApiSectorItem[];
    if (Array.isArray(d.rows)) return d.rows as ApiSectorItem[];
    if (Array.isArray(d.data)) return d.data as ApiSectorItem[];
  }
  if (Array.isArray(o.items)) return o.items as ApiSectorItem[];
  if (Array.isArray(o.rows)) return o.rows as ApiSectorItem[];
  return [];
}

function parseSectorTotal(raw: unknown, fallback: number): number {
  if (raw == null || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const rootTotal = typeof o.total === "number" ? o.total : null;
  const data = o.data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    const nestedTotal = typeof d.total === "number" ? d.total : null;
    if (nestedTotal != null) return nestedTotal;
  }
  if (rootTotal != null) return rootTotal;
  return fallback;
}

/** Load all active sectors for multiselect (value = sector id string, label = name). */
export async function fetchSectorMultiselectOptions(): Promise<MultiSelectFilterOption[]> {
  const allItems: ApiSectorItem[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  const limit = 100;

  while (allItems.length < total) {
    const { data: raw } = await api.get<unknown>("/api/sectors", {
      params: { page, limit, order: "asc", sortBy: "name", status: 1 },
    });
    const items = parseSectorListResponse(raw);
    total = parseSectorTotal(raw, items.length);
    if (items.length === 0) break;
    allItems.push(...items);
    if (items.length < limit) break;
    page += 1;
    if (page > 50) break;
  }

  return allItems
    .map((x) => ({
      value: String(x.id ?? x.sector_id ?? "").trim(),
      label: String(x.name ?? x.sector_name ?? "").trim(),
    }))
    .filter((x) => x.value && x.label)
    .filter((x, i, arr) => arr.findIndex((y) => y.value === x.value) === i)
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
}
