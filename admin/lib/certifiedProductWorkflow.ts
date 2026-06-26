/** Admin certified product edit — PATCH multipart API. */

export const PATCH_ADMIN_CERTIFIED_PRODUCT_BASE = '/api/admin/products/certified';

export function patchAdminCertifiedProductPath(productId: string): string {
  return `${PATCH_ADMIN_CERTIFIED_PRODUCT_BASE}/${encodeURIComponent(productId.trim())}`;
}

export type AdminCertifiedProductPatchParams = {
  productName: string;
  productDetails: string;
  urnNo: string;
  eoiNo: string;
  categoryId: string;
  /** HTML date input value (YYYY-MM-DD) or ISO datetime */
  validTillDate: string;
  image?: File | null;
  removeExistingImage?: boolean;
};

/** Human-readable label for a stored product image URL or path. */
export function productImageFileLabel(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const pathname = new URL(trimmed).pathname;
      const segment = pathname.split("/").filter(Boolean).pop();
      if (segment) return decodeURIComponent(segment);
    }
  } catch {
    /* fall through */
  }
  const parts = trimmed.replace(/\\/g, "/").split("/").filter(Boolean);
  const last = parts[parts.length - 1];
  return last ? decodeURIComponent(last) : trimmed;
}

/** Read updated product image path from certified PATCH response when present. */
export function readCertifiedProductImageFromPatchResponse(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const nested =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : record.product && typeof record.product === "object"
        ? (record.product as Record<string, unknown>)
        : null;
  for (const source of [record, nested]) {
    if (!source) continue;
    for (const key of ["productImage", "product_image", "image", "imageUrl", "image_url"]) {
      const value = source[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }
  return undefined;
}

export function buildAdminCertifiedProductFormData(
  params: AdminCertifiedProductPatchParams,
): FormData {
  const fd = new FormData();
  fd.append('productName', params.productName);
  fd.append('productDetails', params.productDetails);
  fd.append('urnNo', params.urnNo);
  fd.append('eoiNo', params.eoiNo);
  fd.append('categoryId', params.categoryId);
  fd.append('validtillDate', params.validTillDate);
  if (params.image) {
    fd.append('productImage', params.image);
  } else if (params.removeExistingImage) {
    fd.append('remove_image', '1');
    fd.append('delete_image', '1');
    fd.append('productImage', '');
  }
  return fd;
}
