import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';

export type RenewQuickViewProduct = {
  eoiNo: string;
  productName: string;
};

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

export function listRenewQuickViewProducts(
  quickView: RenewQuickViewData | null | undefined
): RenewQuickViewProduct[] {
  if (!quickView || typeof quickView !== 'object') return [];

  const raw =
    quickView.products ?? quickView.productList ?? quickView.eois ?? [];
  if (!Array.isArray(raw)) return [];

  const rows: RenewQuickViewProduct[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const eoiNo = pickString(rec.eoiNo, rec.eoi_no, rec.eoiNumber, rec.eoi_number);
    const productName = pickString(rec.productName, rec.product_name, rec.name);
    if (eoiNo) rows.push({ eoiNo, productName });
  }
  return rows;
}

/** EOI rows from renew details `data[]` (preferred over quick-view for form binding). */
export function listRenewDetailsProducts(
  details: { items?: Array<Record<string, unknown>> } | null | undefined
): RenewQuickViewProduct[] {
  if (!details?.items?.length) return [];

  const rows: RenewQuickViewProduct[] = [];
  for (const item of details.items) {
    if (!item || typeof item !== 'object') continue;
    const pd = item.product_details as Record<string, unknown> | undefined;
    const eoiNo = pickString(pd?.eoiNo, pd?.eoi_no, item.eoiNo, item.eoi_no);
    const productName = pickString(
      pd?.productName,
      pd?.product_name,
      item.productName,
      item.product_name
    );
    if (eoiNo) rows.push({ eoiNo, productName });
  }
  return rows;
}

/** Primary EOI — renew details first, then quick-view summary. */
export function resolvePrimaryRenewEoiNoFromRenewSource(
  details: { items?: Array<Record<string, unknown>> } | null | undefined,
  quickView: RenewQuickViewData | null | undefined
): string {
  const fromDetails = listRenewDetailsProducts(details);
  if (fromDetails.length >= 1) return fromDetails[0].eoiNo;
  return resolvePrimaryRenewEoiNo(quickView);
}

export function resolveRenewEoiNoForProductNameFromRenewSource(
  details: { items?: Array<Record<string, unknown>> } | null | undefined,
  quickView: RenewQuickViewData | null | undefined,
  productName: string
): string {
  const nameKey = productName.trim().toLowerCase();
  if (nameKey) {
    const match = listRenewDetailsProducts(details).find(
      (p) => p.productName.trim().toLowerCase() === nameKey
    );
    if (match?.eoiNo) return match.eoiNo;
    const qvMatch = listRenewQuickViewProducts(quickView).find(
      (p) => p.productName.trim().toLowerCase() === nameKey
    );
    if (qvMatch?.eoiNo) return qvMatch.eoiNo;
  }
  return resolvePrimaryRenewEoiNoFromRenewSource(details, quickView);
}

/** Primary EOI for a URN — single product, nested product_details, or first list item. */
export function resolvePrimaryRenewEoiNo(
  quickView: RenewQuickViewData | null | undefined
): string {
  const products = listRenewQuickViewProducts(quickView);
  if (products.length === 1) return products[0].eoiNo;
  if (products.length > 1) return products[0].eoiNo;

  if (!quickView || typeof quickView !== 'object') return '';

  const pd =
    (quickView.product_details as Record<string, unknown> | undefined) ??
    (quickView.productDetails as Record<string, unknown> | undefined);
  return pickString(pd?.eoiNo, pd?.eoi_no, pd?.eoiNumber);
}

export function resolveRenewEoiNoForProductName(
  quickView: RenewQuickViewData | null | undefined,
  productName: string
): string {
  const nameKey = productName.trim().toLowerCase();
  if (nameKey) {
    const match = listRenewQuickViewProducts(quickView).find(
      (p) => p.productName.trim().toLowerCase() === nameKey
    );
    if (match?.eoiNo) return match.eoiNo;
  }
  return resolvePrimaryRenewEoiNo(quickView);
}

export type TestReportWithEoi = {
  productName: string;
  testReportFileName: string;
  eoiNo?: string;
};

export function enrichRenewTestReportsWithEoi(
  rows: Array<{ productName: string; testReportFileName: string }>,
  quickView: RenewQuickViewData | null | undefined
): TestReportWithEoi[] {
  return rows.map((row) => {
    const eoiNo = resolveRenewEoiNoForProductName(quickView, row.productName);
    return eoiNo ? { ...row, eoiNo } : { ...row };
  });
}
