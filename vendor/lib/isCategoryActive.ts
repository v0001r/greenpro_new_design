/** True when a category row from GET /categories should be shown on the vendor site. */
export function isCategoryActive(cat: Record<string, unknown>): boolean {
  if (cat.is_active === false || cat.isActive === false) return false;

  const raw = cat.category_status ?? cat.categoryStatus ?? cat.status;
  if (raw === 0 || raw === false || raw === "0") return false;
  if (String(raw).toLowerCase() === "inactive") return false;

  if (raw === 1 || raw === true || raw === "1") return true;
  if (String(raw).toLowerCase() === "active") return true;

  // No status field — keep legacy rows visible.
  if (raw == null) return true;

  return Number(raw) === 1;
}
