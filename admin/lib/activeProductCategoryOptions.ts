/**
 * Active product categories for admin dropdowns (EOI / product edit).
 * Mirrors vendor `productService.getCategories` and admin category list fallbacks.
 */

import axios from "axios";
import { api } from "@/lib/api";
import { isValidMongoObjectId } from "@/lib/productMongoId";

function isCategoryActive(cat: Record<string, unknown>): boolean {
  if (cat.is_active === false || cat.isActive === false) return false;

  const raw = cat.category_status ?? cat.categoryStatus ?? cat.status;
  if (raw === 0 || raw === false || raw === "0") return false;
  if (String(raw).toLowerCase() === "inactive") return false;

  if (raw === 1 || raw === true || raw === "1") return true;
  if (String(raw).toLowerCase() === "active") return true;

  if (raw == null) return true;

  return Number(raw) === 1;
}

function readApiString(source: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

function parseCategoriesListPayload(raw: unknown): Array<Record<string, unknown>> {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;

  if (typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;

  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Request failed";
    throw new Error(msg);
  }

  const data = o.data;
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) return d.items as Array<Record<string, unknown>>;
    if (Array.isArray(d.rows)) return d.rows as Array<Record<string, unknown>>;
    if (Array.isArray(d.categories)) return d.categories as Array<Record<string, unknown>>;
    if (Array.isArray(d.data)) return d.data as Array<Record<string, unknown>>;
  }
  if (Array.isArray(o.items)) return o.items as Array<Record<string, unknown>>;
  if (Array.isArray(o.rows)) return o.rows as Array<Record<string, unknown>>;
  if (Array.isArray(o.categories)) return o.categories as Array<Record<string, unknown>>;
  return [];
}

const LIST_CATEGORIES_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_CATEGORIES_LIST_PATH?.trim()) || "/categories";

const CATEGORY_LIST_FALLBACK_PATHS = ["/categories", "/category", "/category/list", "/categories/list"];

function buildCategoryListPaths(): string[] {
  const set = new Set<string>();
  const primary = LIST_CATEGORIES_PATH?.trim();
  if (primary) set.add(primary);
  CATEGORY_LIST_FALLBACK_PATHS.forEach((p) => set.add(p));
  return Array.from(set);
}

export type ProductCategoryOption = { value: string; label: string; rawMaterialForms?: string };

/** GET active categories; `value` is category document `_id` for `PUT /product-registration/{id}`. */
export async function fetchActiveProductCategoryOptions(): Promise<ProductCategoryOption[]> {
  let last404: unknown = null;
  const paths = buildCategoryListPaths();

  for (const path of paths) {
    try {
      const { data } = await api.get<unknown>(path, { params: { status: 1 } });
      last404 = null;
      const rows = parseCategoriesListPayload(data);
      const seen = new Set<string>();
      const options: ProductCategoryOption[] = [];

      for (const row of rows) {
        if (!isCategoryActive(row)) continue;
        const id = readApiString(row, "_id", "id");
        if (!isValidMongoObjectId(id)) continue;
        const label =
          readApiString(row, "category_name", "categoryName", "name", "title") || "Unnamed category";
        const rawMaterialForms = readApiString(
          row,
          "category_raw_material_forms",
          "categoryRawMaterialForms"
        );
        if (seen.has(id)) continue;
        seen.add(id);
        options.push({
          value: id,
          label,
          ...(rawMaterialForms ? { rawMaterialForms } : {}),
        });
      }

      return options;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        last404 = err;
        continue;
      }
      throw err;
    }
  }

  if (last404) throw last404;
  return [];
}
