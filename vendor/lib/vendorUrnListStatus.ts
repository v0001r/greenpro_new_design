import type { EOIProduct } from '@/services/product.service';

/** URN-level status labels returned from list APIs and shown in vendor hierarchies. */
export type VendorEoiUrnStatusLabel =
  | 'Active'
  | 'Pending'
  | 'Inactive'
  | 'Rejected'
  | 'Certified'
  | 'Expired';

export function readEoiProductStatusCode(product: EOIProduct): number {
  const row = product as Record<string, unknown>;
  const candidates = [product.productStatus, row.product_status, product.status];
  for (const candidate of candidates) {
    const n = Number(candidate);
    if (Number.isFinite(n)) return n;
  }

  const statusLabel = String(row.statusLabel ?? row.status_label ?? '')
    .trim()
    .toLowerCase();
  if (statusLabel === 'rejected') return 3;
  if (statusLabel === 'certified' || statusLabel === 'approved') return 2;
  if (statusLabel === 'submitted') return 1;
  if (statusLabel === 'expired') return 4;
  return 0;
}

function refineUrnStatusFromEois(
  apiStatus: VendorEoiUrnStatusLabel,
  eois: EOIProduct[]
): VendorEoiUrnStatusLabel {
  if (!eois.length) return apiStatus;
  if (apiStatus === 'Rejected' || apiStatus === 'Certified' || apiStatus === 'Expired') {
    return apiStatus;
  }

  const codes = eois.map(readEoiProductStatusCode);
  const allRejected = codes.length > 0 && codes.every((code) => code === 3);
  if (allRejected) return 'Rejected';

  const allExpired = codes.length > 0 && codes.every((code) => code === 4);
  if (allExpired) return 'Expired';

  const hasActive = codes.some((code) => code === 0 || code === 1 || code === 2);
  const hasRejected = codes.some((code) => code === 3);

  if (apiStatus === 'Inactive') {
    if (hasRejected && !hasActive) return 'Rejected';
    return 'Inactive';
  }

  if (hasRejected && !hasActive) return 'Rejected';

  return apiStatus;
}

/**
 * Normalize URN status from `GET /product-registration/list` (and renew list fallbacks).
 * Maps numeric codes, string labels, and upgrades API `Inactive` to `Rejected` when EOIs are rejected.
 */
export function normalizeVendorUrnListStatusFromApi(
  statusRaw: unknown,
  eois: EOIProduct[] = []
): VendorEoiUrnStatusLabel {
  const n = typeof statusRaw === 'number' ? statusRaw : Number(statusRaw);
  let mapped: VendorEoiUrnStatusLabel;

  if (Number.isFinite(n) && String(statusRaw ?? '').trim() !== '') {
    if (n === 1) mapped = 'Active';
    else if (n === 0) mapped = 'Pending';
    else if (n === 2) mapped = 'Certified';
    else if (n === 3) mapped = 'Rejected';
    else if (n === 4) mapped = 'Expired';
    else mapped = 'Pending';
  } else {
    const s = String(statusRaw ?? '').trim().toLowerCase();
    if (s === 'active' || s === 'submitted') mapped = 'Active';
    else if (s === 'certified' || s.includes('certif')) mapped = 'Certified';
    else if (s === 'rejected' || s.includes('reject')) mapped = 'Rejected';
    else if (s === 'expired' || s.includes('expir')) mapped = 'Expired';
    else if (s === 'inactive') mapped = 'Inactive';
    else if (s === 'pending') mapped = 'Pending';
    else mapped = 'Pending';
  }

  return refineUrnStatusFromEois(mapped, eois);
}

/** Badge label for vendor EOI list URN rows (e.g. Active → Submitted). */
export function resolveVendorUrnListDisplayStatus(
  urnStatus: VendorEoiUrnStatusLabel,
  eois: EOIProduct[] = [],
  getProductStatus: (product: EOIProduct) => number = readEoiProductStatusCode
): string {
  if (urnStatus === 'Rejected') return 'Rejected';
  if (urnStatus === 'Certified') return 'Certified';
  if (urnStatus === 'Expired') return 'Expired';
  if (urnStatus === 'Inactive') return 'Inactive';
  if (urnStatus === 'Active') return 'Submitted';
  if (urnStatus !== 'Pending') return urnStatus;

  const hasSubmitted = eois.some((eoi) => getProductStatus(eoi) === 1);
  return hasSubmitted ? 'Submitted' : 'Pending';
}
