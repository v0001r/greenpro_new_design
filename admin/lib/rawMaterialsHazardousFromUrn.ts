/** Read raw materials hazardous details from URN details API (vendor parity). */

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

type HazardousDetailsRecord = {
  details?: string;
  eoiNo?: string;
  urnNo?: string;
};

/** GET may return `raw_materials_hazardous` as an object or an array with one row. */
export function extractHazardousDetailsFromUrnItem(
  item: { raw_materials_hazardous?: HazardousDetailsRecord | HazardousDetailsRecord[] } | null | undefined,
): string {
  const raw = item?.raw_materials_hazardous;
  if (!raw) return "";
  if (Array.isArray(raw)) return pickString(raw[0]?.details);
  return pickString(raw.details);
}

export function extractHazardousDetailsFromDetailsItems(
  items: Array<{ raw_materials_hazardous?: HazardousDetailsRecord | HazardousDetailsRecord[] }>,
): string {
  for (const item of items) {
    const text = extractHazardousDetailsFromUrnItem(item);
    if (text) return text;
  }
  return "";
}
