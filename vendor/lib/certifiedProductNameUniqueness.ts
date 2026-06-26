import type { EOIListResult, EOIProduct } from '@/services/product.service';

export const PRODUCT_NAME_ALREADY_EXISTS_MESSAGE =
  'Product Name already exists. Please enter a unique Product Name.';

export type CertifiedProductNameEntry = {
  productId: string;
  name: string;
};

export function normalizeProductNameKey(name: string): string {
  return name.trim().toLowerCase();
}

function readProductIdFromEoi(product: EOIProduct): string {
  const row = product as Record<string, unknown>;
  const id =
    product._id ??
    product.productMongoId ??
    row.id ??
    row.productId ??
    row.product_id;
  return id != null ? String(id).trim() : '';
}

export function collectCertifiedProductNameEntriesFromList(
  result: EOIListResult | null | undefined
): CertifiedProductNameEntry[] {
  if (!result) return [];
  const byKey = new Map<string, CertifiedProductNameEntry>();
  const add = (product: EOIProduct) => {
    const name = String(product.productName ?? '').trim();
    if (!name) return;
    const productId = readProductIdFromEoi(product);
    const mapKey = productId || normalizeProductNameKey(name);
    if (!byKey.has(mapKey)) {
      byKey.set(mapKey, { productId, name });
    }
  };
  for (const p of result.products ?? []) add(p);
  for (const g of result.urns ?? []) {
    for (const e of g.eois ?? []) add(e);
  }
  return Array.from(byKey.values());
}

export function collectCertifiedProductNamesFromList(
  result: EOIListResult | null | undefined
): string[] {
  return collectCertifiedProductNameEntriesFromList(result).map((entry) => entry.name);
}

export function getProductNameDuplicateError(
  candidateName: string,
  existing: Iterable<string | CertifiedProductNameEntry>,
  options?: { excludeName?: string; excludeProductId?: string }
): string | undefined {
  const key = normalizeProductNameKey(candidateName);
  if (!key) return undefined;
  const excludeKey = options?.excludeName ? normalizeProductNameKey(options.excludeName) : '';
  const excludeProductId = String(options?.excludeProductId ?? '').trim();
  for (const item of existing) {
    const entry =
      typeof item === 'string' ? { productId: '', name: item } : item;
    if (excludeProductId && entry.productId === excludeProductId) continue;
    const ek = normalizeProductNameKey(entry.name);
    if (!ek || ek === excludeKey) continue;
    if (ek === key) return PRODUCT_NAME_ALREADY_EXISTS_MESSAGE;
  }
  return undefined;
}

export function isApiPendingNameChangeRequestMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('pending request') && lower.includes('already exists');
}

export function isApiProductNameDuplicateMessage(message: string): boolean {
  const lower = message.toLowerCase();
  if (isApiPendingNameChangeRequestMessage(message)) return false;
  return (
    lower.includes('product name already exists') ||
    (lower.includes('already exists') && lower.includes('product')) ||
    (lower.includes('duplicate') && lower.includes('product name')) ||
    (/\bunique\b/.test(lower) && lower.includes('product'))
  );
}
