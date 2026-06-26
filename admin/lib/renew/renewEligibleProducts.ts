/** EOI product_status values used across vendor/admin portals. */
export const PRODUCT_STATUS_CERTIFIED = 2;
export const PRODUCT_STATUS_REJECTED = 3;

export function readProductStatus(row: Record<string, unknown>): number {
  const raw = row.productStatus ?? row.product_status ?? row.status;
  const n = Number(raw);
  return Number.isFinite(n) ? n : -1;
}

/** Certified only; rejected (and other non-certified) rows must not appear in renew UI. */
export function isRenewEligibleProduct(row: Record<string, unknown>): boolean {
  return readProductStatus(row) === PRODUCT_STATUS_CERTIFIED;
}

export function filterRenewEligibleProducts<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.filter(isRenewEligibleProduct);
}

export function readProductEoiNo(row: Record<string, unknown>): string {
  return String(row.eoiNo ?? row.eoi_no ?? row.eoiNumber ?? "").trim();
}

/** Keep only plant rows whose EOI is in the certified products set. */
export function filterPlantsToCertifiedEois(
  plants: Array<Record<string, unknown>>,
  certifiedEois: Set<string>
): Array<Record<string, unknown>> {
  if (certifiedEois.size === 0) return [];
  return plants.filter((row) => {
    const eoi = readProductEoiNo(row);
    return Boolean(eoi && certifiedEois.has(eoi));
  });
}

export function buildCertifiedEoiSet(
  products: Array<Record<string, unknown>>,
  detailItems?: Array<{ product_details?: { eoiNo?: string; productStatus?: number } | null }>
): Set<string> {
  const keys = new Set(
    products.map((row) => readProductEoiNo(row)).filter(Boolean)
  );
  if (keys.size > 0) return keys;

  for (const item of detailItems ?? []) {
    const pd = item.product_details;
    if (!pd?.eoiNo?.trim()) continue;
    const statusRow = {
      productStatus: pd.productStatus,
      product_status: pd.productStatus,
      eoiNo: pd.eoiNo,
    };
    if (isRenewEligibleProduct(statusRow)) {
      keys.add(pd.eoiNo.trim());
    }
  }
  return keys;
}
