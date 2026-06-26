import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";

/** Canonical keys for the four standards sectors (order + dedupe). */
const STANDARDS_SECTOR_ORDER = [
  "building",
  "industries",
  "consumer products",
  "facility services",
] as const;

type StandardsSectorCanonical = (typeof STANDARDS_SECTOR_ORDER)[number];

const DISPLAY_FOR_STANDARDS_SECTOR: Record<StandardsSectorCanonical, string> = {
  building: "Building",
  industries: "Industries",
  "consumer products": "Consumer Products",
  "facility services": "Facility Services",
};

function normalizeSectorLabelForMatch(raw: string): string {
  return String(raw ?? "")
    .replace(/\u00a0/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Map API sector label → canonical bucket (or null if not one of the four standards sectors).
 * Handles common backend variants (e.g. "Industry" / "Industrial" vs "Industries").
 */
export function normalizeStandardsSectorKeyFromLabel(label: string): StandardsSectorCanonical | null {
  const t = normalizeSectorLabelForMatch(label);
  if (!t) return null;

  if (t === "building") return "building";

  if (
    t === "industries" ||
    t === "industry" ||
    t === "industrial" ||
    t.startsWith("industrial ") ||
    /\bindustries\b/.test(t)
  ) {
    return "industries";
  }

  if (t === "consumer products" || t === "consumer product" || /\bconsumer\s+products?\b/.test(t)) {
    return "consumer products";
  }

  if (t === "facility services" || t === "facility service" || /\bfacility\s+services?\b/.test(t)) {
    return "facility services";
  }

  return null;
}

/**
 * Keep only the four sectors used for standards; stable display labels; fixed order.
 * Use with {@link fetchSectorMultiselectOptions} results on Manage Standards.
 */
export function filterMultiselectOptionsForStandardsSectors(
  options: MultiSelectFilterOption[]
): MultiSelectFilterOption[] {
  const rank = new Map<string, number>(STANDARDS_SECTOR_ORDER.map((k, i) => [k, i]));
  const seen = new Set<StandardsSectorCanonical>();
  const picked: MultiSelectFilterOption[] = [];

  for (const o of options) {
    const key = normalizeStandardsSectorKeyFromLabel(o.label);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    picked.push({
      ...o,
      label: DISPLAY_FOR_STANDARDS_SECTOR[key],
    });
  }

  return picked.sort(
    (a, b) =>
      (rank.get(normalizeStandardsSectorKeyFromLabel(a.label)!) ?? 99) -
      (rank.get(normalizeStandardsSectorKeyFromLabel(b.label)!) ?? 99)
  );
}

/** Normalize sector id list from standard API payloads (list/detail). */
export function pickSectorIdsFromApi(item: Record<string, unknown>): number[] {
  const rawList =
    item.sector_ids ??
    item.sectorIds ??
    item.sectors ??
    item.sector_id_list ??
    item.sectorIdList ??
    item.category_ids ??
    item.categoryIds;

  if (Array.isArray(rawList)) {
    const nums = rawList
      .map((x) => {
        if (typeof x === "number" && Number.isFinite(x)) return x;
        if (typeof x === "string") {
          const n = Number(x.trim());
          return Number.isFinite(n) ? n : NaN;
        }
        if (x != null && typeof x === "object") {
          const o = x as Record<string, unknown>;
          const id = o.id ?? o.sector_id ?? o.sectorId ?? o.category_id ?? o.categoryId;
          if (typeof id === "number" && Number.isFinite(id)) return id;
          if (typeof id === "string") {
            const n = Number(id.trim());
            return Number.isFinite(n) ? n : NaN;
          }
        }
        return NaN;
      })
      .filter((n) => Number.isFinite(n));
    if (nums.length) return [...new Set(nums)];
  }

  const single =
    item.sector_id ?? item.sectorId ?? item.sector ?? item.category_id ?? item.categoryId;
  if (typeof single === "number" && Number.isFinite(single)) return [single];
  if (typeof single === "string") {
    const n = Number(single.trim());
    if (Number.isFinite(n)) return [n];
  }
  return [];
}

export function normalizeSectorIdStrings(ids: string[]): number[] {
  return Array.from(
    new Set(
      ids
        .map((id) => Number(String(id ?? "").trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
    )
  );
}

/**
 * Multipart sector/category relation fields for standards (and similar) APIs.
 * Sends modern `sector_*` keys plus legacy `category_*` aliases many backends still validate.
 */
export function appendSectorsToFormData(fd: FormData, sectorIdStrings: string[]) {
  const nums = normalizeSectorIdStrings(sectorIdStrings);
  if (!nums.length) return;
  const first = String(nums[0]);
  fd.append("sectors", JSON.stringify(nums));
  fd.append("sector_ids", JSON.stringify(nums));
  fd.append("category_ids", JSON.stringify(nums));
  fd.append("sector_id", first);
  fd.append("category_id", first);
  nums.forEach((id) => {
    const s = String(id);
    fd.append("sectors[]", s);
    fd.append("sector_ids[]", s);
    fd.append("category_ids[]", s);
  });
}

export function sectorIdSetsEqual(a: string[], b: string[]): boolean {
  const sa = [...normalizeSectorIdStrings(a)].map(String).sort();
  const sb = [...normalizeSectorIdStrings(b)].map(String).sort();
  if (sa.length !== sb.length) return false;
  return sa.every((v, i) => v === sb[i]);
}
