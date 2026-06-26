export type ApiCategoryItem = {
  category_id: number;
  category_name: string;
};

function isCategoryActiveRow(r: Record<string, unknown>): boolean {
  const raw = r.category_status ?? r.categoryStatus ?? r.status;
  if (raw === 0 || raw === false || raw === "0") return false;
  if (String(raw).toLowerCase() === "inactive") return false;
  if (raw === 1 || raw === true || raw === "1") return true;
  if (String(raw).toLowerCase() === "active") return true;
  if (raw == null) return true;
  return Number(raw) === 1;
}

export type ParseCategoriesListOptions = {
  /** When true (default), drop rows with category_status 0 / inactive. */
  activeOnly?: boolean;
};

/**
 * Normalizes GET `/categories` (and similar) payloads into `{ category_id, category_name }[]`.
 */
export function parseCategoriesListResponse(
  raw: unknown,
  options?: ParseCategoriesListOptions
): ApiCategoryItem[] {
  const activeOnly = options?.activeOnly !== false;
  if (raw == null || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Failed to load categories";
    throw new Error(msg);
  }
  const data = o.data;
  let list: unknown[] = [];
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) list = d.items;
    else if (Array.isArray(d.rows)) list = d.rows;
    else if (Array.isArray(d.categories)) list = d.categories;
    else if (Array.isArray(d.data)) list = d.data;
  }
  if (list.length === 0) {
    if (Array.isArray(o.items)) list = o.items;
    else if (Array.isArray(o.rows)) list = o.rows;
    else if (Array.isArray(o.categories)) list = o.categories;
  }
  return list
    .map((row) => {
      if (row == null || typeof row !== "object") return null;
      const r = row as Record<string, unknown>;
      if (activeOnly && !isCategoryActiveRow(r)) return null;
      const idRaw = r.category_id ?? r.categoryId;
      const nameRaw = r.category_name ?? r.categoryName ?? r.name;
      const id =
        typeof idRaw === "number"
          ? idRaw
          : typeof idRaw === "string"
            ? Number(idRaw.trim())
            : NaN;
      const name = typeof nameRaw === "string" ? nameRaw.trim() : "";
      if (!Number.isFinite(id) || !name) return null;
      return { category_id: id, category_name: name };
    })
    .filter((x): x is ApiCategoryItem => x != null);
}
