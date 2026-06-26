/**
 * Certification payment `productsToBeCertified` — JSON array of numeric `productId` values.
 */

/** Vendor/admin numeric codes: 0=pending, 1=submitted, 2=approved/certified, 3=rejected */
export const PRODUCT_STATUS_PENDING = 0;
export const PRODUCT_STATUS_SUBMITTED = 1;
export const PRODUCT_STATUS_APPROVED = 2;
export const PRODUCT_STATUS_REJECTED = 3;

export type CertifiableProductOption = {
  productId: number;
  eoiNo: string;
  productName: string;
  productStatus: number;
};

export function parseNumericProductId(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

/**
 * Legacy rows: vendor submit-for-review set `urn_status` to 4 but left `product_status` at 0.
 * Treat those as submitted for admin UI and certification selection.
 */
export function resolveEffectiveProductStatus(
  productStatus: number,
  urnStatus?: number | null
): number {
  if (
    productStatus === PRODUCT_STATUS_PENDING &&
    urnStatus != null &&
    Number.isFinite(urnStatus) &&
    urnStatus >= 4
  ) {
    return PRODUCT_STATUS_SUBMITTED;
  }
  return productStatus;
}

export function formatProductStatusLabel(
  statusCode: number | null | undefined,
  urnStatus?: number | null
): string {
  const effective =
    statusCode == null
      ? PRODUCT_STATUS_PENDING
      : resolveEffectiveProductStatus(statusCode, urnStatus);
  if (effective === PRODUCT_STATUS_APPROVED) return "Certified";
  if (effective === PRODUCT_STATUS_REJECTED) return "Rejected";
  if (effective === PRODUCT_STATUS_SUBMITTED) return "Submitted";
  return "Pending";
}

export function readProductIdFromDetails(
  productDetails: Record<string, unknown> | null | undefined
): number | null {
  if (!productDetails) return null;
  return parseNumericProductId(productDetails.productId ?? productDetails.product_id);
}

/** Parse `productsToBeCertified` stored as JSON array string e.g. `"[42,57]"`. */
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

export function stringifyCertifiedProductIds(ids: number[]): string {
  const normalized = [...new Set(ids.map((id) => parseNumericProductId(id)).filter((id): id is number => id != null))].sort(
    (a, b) => a - b
  );
  return JSON.stringify(normalized);
}

function normalizeCertificationSelectionStatus(raw: unknown): number | null {
  if (raw == null) return null;
  const asNumber = Number(raw);
  if (Number.isFinite(asNumber)) return asNumber;
  const text = String(raw).trim().toLowerCase();
  if (!text) return null;
  if (text === "submitted") return PRODUCT_STATUS_SUBMITTED;
  if (text === "approved" || text === "verified") return PRODUCT_STATUS_APPROVED;
  return null;
}

export function readProductStatusFromDetails(
  productDetails: Record<string, unknown> | null | undefined
): number {
  if (!productDetails) return 0;
  const candidates: unknown[] = [
    productDetails.productStatus,
    productDetails.product_status,
    productDetails.status,
    productDetails.activity_status,
  ];
  for (const candidate of candidates) {
    const normalized = normalizeCertificationSelectionStatus(candidate);
    if (normalized != null) return normalized;
  }
  return 0;
}

export function isEligibleForCertificationSelection(productStatus: number | undefined): boolean {
  return (
    productStatus === PRODUCT_STATUS_SUBMITTED ||
    productStatus === PRODUCT_STATUS_APPROVED
  );
}

export function buildUrnProductLookup(
  items: Array<{ product_details?: Record<string, unknown> | null }>
): Map<number, CertifiableProductOption> {
  const map = new Map<number, CertifiableProductOption>();
  for (const item of items) {
    const pd = item.product_details;
    if (!pd || typeof pd !== "object") continue;
    const productId = readProductIdFromDetails(pd);
    if (productId == null) continue;
    const urnStatusRaw = pd.urnStatus ?? pd.urn_status;
    const urnStatus =
      typeof urnStatusRaw === "number"
        ? urnStatusRaw
        : urnStatusRaw != null && String(urnStatusRaw).trim()
          ? Number(String(urnStatusRaw).trim())
          : null;
    map.set(productId, {
      productId,
      eoiNo: String(pd.eoiNo ?? pd.eoi_no ?? "").trim(),
      productName: String(pd.productName ?? pd.product_name ?? "").trim(),
      productStatus: readProductStatusFromDetails(pd),
    });
  }
  return map;
}

export function buildCertifiableProductOptions(
  items: Array<{ product_details?: Record<string, unknown> | null }>
): CertifiableProductOption[] {
  const lookup = buildUrnProductLookup(items);
  return [...lookup.values()].filter((p) => isEligibleForCertificationSelection(p.productStatus));
}

export function formatCertifiedProductLabel(option: CertifiableProductOption): string {
  return option.productName || option.eoiNo || `Product ${option.productId}`;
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
        "Invalid product selection — re-save certification fee using the product picker (numeric product IDs required).",
    };
  }

  const lines = ids.map((id) => {
    const p = lookup.get(id);
    if (!p) return `Product ID ${id}`;
    return formatCertifiedProductLabel(p);
  });
  return { lines, invalid: false };
}

export function hasValidCertifiedProductIds(raw?: string | null): boolean {
  return parseCertifiedProductIds(raw).length > 0;
}
