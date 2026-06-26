/**
 * Certification payment `productsToBeCertified` — JSON array of numeric `productId` values.
 */

export const PRODUCT_STATUS_SUBMITTED = 1;

export type CertifiableProductOption = {
  productId: number;
  eoiNo: string;
  productName: string;
  productStatus: number;
};

export function parseNumericProductId(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

export function readProductIdFromDetails(
  productDetails: Record<string, unknown> | null | undefined
): number | null {
  if (!productDetails) return null;
  return parseNumericProductId(productDetails.productId ?? productDetails.product_id);
}

export function parseCertifiedProductIds(raw?: string | null): number[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw.trim());
    if (!Array.isArray(parsed)) return [];
    const ids: number[] = [];
    for (const x of parsed) {
      const id = parseNumericProductId(x);
      if (id != null) ids.push(id);
    }
    return [...new Set(ids)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function buildUrnProductLookupFromEoiRows(
  rows: Array<Record<string, unknown>>
): Map<number, CertifiableProductOption> {
  const map = new Map<number, CertifiableProductOption>();
  for (const row of rows) {
    const productId = parseNumericProductId(row.productId ?? row.product_id);
    if (productId == null) continue;
    map.set(productId, {
      productId,
      eoiNo: String(row.eoiNo ?? row.eoi_no ?? "").trim(),
      productName: String(row.productName ?? row.product_name ?? "").trim(),
      productStatus: Number(row.productStatus ?? row.product_status ?? 0) || 0,
    });
  }
  return map;
}

export function formatCertifiedProductLabel(option: CertifiableProductOption): string {
  const name = option.productName || option.eoiNo || `Product ${option.productId}`;
  return option.eoiNo ? `${name} (${option.eoiNo})` : name;
}

export function formatCertifiedProductsDisplay(
  raw: string | null | undefined,
  lookup: Map<number, CertifiableProductOption>
): { lines: string[]; invalid: boolean; warning?: string } {
  if (!raw?.trim()) return { lines: [], invalid: false };

  const ids = parseCertifiedProductIds(raw);
  if (ids.length === 0) {
    const legacy = raw.trim();
    const looksLikeJson = legacy.startsWith("[");
    return {
      lines: looksLikeJson ? [] : [legacy],
      invalid: true,
      warning:
        "Invalid product selection on this certification fee. Contact admin to re-assign using product IDs.",
    };
  }

  const lines = ids.map((id) => {
    const p = lookup.get(id);
    if (!p) return `Product ID ${id}`;
    return formatCertifiedProductLabel(p);
  });
  return { lines, invalid: false };
}

export function formatCertifiedProductsDisplayValue(
  raw: string | null | undefined,
  lookup: Map<number, CertifiableProductOption>
): string {
  const display = formatCertifiedProductsDisplay(raw, lookup);
  if (display.lines.length > 0) return display.lines.join("\n");
  if (display.invalid && display.warning) return display.warning;
  return raw?.trim() || "—";
}
