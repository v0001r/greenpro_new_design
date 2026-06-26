type UrnDetailsLike = {
  product_details?: Record<string, unknown>;
  product_details_list?: unknown[];
};

function readEoiNo(row: Record<string, unknown>): string {
  return String(row.eoiNo ?? row.eoiNumber ?? row.eoi_no ?? "").trim();
}

/** When navigating with `?eoiNo=`, align `product_details` with that EOI on the URN. */
export function applyEoiFocusToUrnDetailsItem<T extends UrnDetailsLike>(
  item: T | null | undefined,
  eoiNo: string | null | undefined
): T | null | undefined {
  if (!item) return item;
  const target = String(eoiNo ?? "").trim();
  if (!target) return item;

  const list = Array.isArray(item.product_details_list) ? item.product_details_list : [];
  const match = list.find((row) => {
    if (!row || typeof row !== "object") return false;
    return readEoiNo(row as Record<string, unknown>) === target;
  });

  if (!match || typeof match !== "object") return item;
  return { ...item, product_details: match as Record<string, unknown> };
}
