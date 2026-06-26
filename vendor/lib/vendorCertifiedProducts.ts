import type { EOIListResult, EOIProduct, UrnProductDetailsResponseItem } from '@/services/product.service';

export type CertifiedEoiStatusLabel =
  | 'Pending'
  | 'Submitted'
  | 'Certified'
  | 'Rejected'
  | 'Expired';

export function getCertifiedEoiStatus(product: EOIProduct): CertifiedEoiStatusLabel {
  const label = String(product.statusLabel ?? '').trim();
  if (
    label === 'Certified' ||
    label === 'Expired' ||
    label === 'Pending' ||
    label === 'Submitted' ||
    label === 'Rejected'
  ) {
    return label;
  }
  const code = Number(product.productStatus ?? product.status ?? 0);
  if (code === 2) {
    const vt = product.validtillDate ?? product.validTill;
    if (vt && new Date(String(vt)).getTime() < Date.now()) return 'Expired';
    return 'Certified';
  }
  if (code === 4) return 'Expired';
  if (code === 1) return 'Submitted';
  if (code === 3) return 'Rejected';
  return 'Pending';
}

export function certifiedStatusBadgeClass(label: CertifiedEoiStatusLabel): string {
  switch (label) {
    case 'Certified':
      return 'bg-emerald-100 text-emerald-800';
    case 'Expired':
      return 'bg-gray-100 text-gray-700';
    case 'Rejected':
      return 'bg-red-100 text-red-800';
    case 'Submitted':
      return 'bg-blue-100 text-blue-800';
    default:
      return 'bg-amber-100 text-amber-800';
  }
}

export function formatCertifiedDate(value: unknown): string {
  if (value == null || value === '') return '—';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/** Certificate PDF valid-till line (legacy: "December 2028"). */
export function formatCertificateValidDate(value: unknown): string {
  if (value == null || value === '') return '';
  const raw = String(value).trim();
  const decemberMatch = raw.match(/^December\s+(\d{4})$/i);
  if (decemberMatch) return `December ${decemberMatch[1]}`;
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return `December ${d.getFullYear()}`;
  return raw;
}

export function getCertifiedValidTill(product: EOIProduct): string {
  return formatCertifiedDate(product.validtillDate ?? product.validTill);
}

export function getCertifiedCategoryName(product: EOIProduct): string {
  if (product.category?.categoryName) return product.category.categoryName;
  if (product.category?.name) return product.category.name;
  if (product.category?.category_name) return product.category.category_name;
  if (product.categoryName) return product.categoryName;
  if (product.category_name) return product.category_name;
  return '—';
}

export function getCertifiedEoiNo(product: EOIProduct): string {
  return product.eoiNo || product.eoiNumber || product.ediNo || '—';
}

function pickTrimmedString(...values: unknown[]): string {
  for (const value of values) {
    if (value == null) continue;
    if (typeof value === 'string' || typeof value === 'number') {
      const text = String(value).trim();
      if (text) return text;
    }
  }
  return '';
}

/** Resolve product description from list/detail API shapes (flat or nested `product_details`). */
export function getCertifiedProductDetails(product: EOIProduct): string {
  const raw = product as Record<string, unknown>;

  const direct = pickTrimmedString(
    raw.productDetails,
    raw.description,
    raw.productDescription,
    raw.product_description,
    raw.product_detail,
    raw.details
  );
  if (direct) return direct;

  const pdBlock = raw.product_details;
  if (pdBlock && typeof pdBlock === 'object' && !Array.isArray(pdBlock)) {
    const nested = pdBlock as Record<string, unknown>;
    const fromNested = pickTrimmedString(
      nested.productDetails,
      nested.product_details,
      nested.description,
      nested.productDescription,
      nested.product_description,
      nested.details
    );
    if (fromNested) return fromNested;
  }

  if (typeof pdBlock === 'string') {
    const text = pdBlock.trim();
    if (text && !text.startsWith('{') && !text.startsWith('[')) return text;
  }

  const targetEoi = getCertifiedEoiNo(product);
  const list = raw.product_details_list;
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      const rowEoi = pickTrimmedString(row.eoiNo, row.eoi_no, row.eoiNumber, row.eoi_number);
      if (targetEoi !== '—' && rowEoi && rowEoi === targetEoi) {
        const match = pickTrimmedString(
          row.productDetails,
          row.product_details,
          row.description,
          row.productDescription,
          row.product_description
        );
        if (match) return match;
      }
    }
    const first = list[0];
    if (first && typeof first === 'object') {
      const fallback = pickTrimmedString(
        (first as Record<string, unknown>).productDetails,
        (first as Record<string, unknown>).product_details,
        (first as Record<string, unknown>).description,
        (first as Record<string, unknown>).productDescription,
        (first as Record<string, unknown>).product_description
      );
      if (fallback) return fallback;
    }
  }

  return '';
}

/** Fallback when list rows omit description — read from GET /products/details/:urn. */
export function getCertifiedProductDetailsFromUrnItem(
  item: UrnProductDetailsResponseItem | null | undefined,
  eoiNo?: string
): string {
  if (!item) return '';
  const targetEoi = String(eoiNo ?? '').trim();

  const pd = item.product_details as Record<string, unknown> | undefined;
  if (pd && typeof pd === 'object') {
    const mainEoi = pickTrimmedString(pd.eoiNo, pd.eoi_no, pd.eoiNumber);
    if (!targetEoi || !mainEoi || mainEoi === targetEoi) {
      const fromMain = pickTrimmedString(
        pd.productDetails,
        pd.product_details,
        pd.description,
        pd.productDescription,
        pd.product_description
      );
      if (fromMain) return fromMain;
    }
  }

  const list = item.product_details_list;
  if (Array.isArray(list)) {
    for (const row of list) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const rowEoi = pickTrimmedString(r.eoiNo, r.eoi_no, r.eoiNumber, r.eoi_number);
      if (targetEoi && rowEoi && rowEoi !== targetEoi) continue;
      const desc = pickTrimmedString(
        r.productDetails,
        r.product_details,
        r.description,
        r.productDescription,
        r.product_description
      );
      if (desc) return desc;
    }
  }

  return '';
}

export function getCertifiedUrnNo(product: EOIProduct): string {
  return product.urnNo || product.urnNumber || '—';
}

export function getCertifiedLocation(product: EOIProduct): string {
  const city = product.city?.trim();
  const state = product.stateName?.trim();
  if (city && state) return `${city}, ${state}`;
  return city || state || '—';
}

export function getManufacturingUnitsCount(product: EOIProduct): number {
  const row = product as Record<string, unknown>;
  if (row.hpUnits != null) return Number(row.hpUnits);
  if (Array.isArray(product.plants)) return product.plants.length;
  if (row.manufacturingUnits != null) return Number(row.manufacturingUnits);
  if (row.mfUnits != null) return Number(row.mfUnits);
  return 0;
}

export function formatPlantCertificateLocation(plant: Record<string, unknown>): string {
  const additional = String(
    plant.additionalPlantInfo ?? plant.additional_plant_info ?? ''
  ).trim();
  const plantLocation = String(plant.plantLocation ?? plant.plant_location ?? '').trim();
  const city = String(plant.city ?? '').trim();
  const state = String(plant.stateName ?? plant.state_name ?? plant.state ?? '').trim();
  const country = String(plant.countryName ?? plant.country_name ?? '').trim();

  const parts = additional
    ? [additional, city, state, country]
    : [plantLocation, city, state, country];
  const unique = parts.filter(Boolean).filter((value, index, all) => all.indexOf(value) === index);
  return unique.join(', ');
}

export function getCertificateLocationForProduct(product: EOIProduct): string {
  const explicit = String(product.location ?? '').trim();
  if (explicit) return explicit;
  const city = String(product.city ?? '').trim();
  const state = String(product.state ?? product.stateName ?? '').trim();
  if (city && state) return `${city}, ${state}`;
  return city || state;
}

/** One certificate location per manufacturing plant (falls back to product-level location). */
export function getCertificateLocationsForProduct(product: EOIProduct): string[] {
  const plants = product.plants;
  if (Array.isArray(plants) && plants.length > 0) {
    const locations = plants
      .map((plant) =>
        formatPlantCertificateLocation(
          plant && typeof plant === 'object' ? (plant as Record<string, unknown>) : {}
        )
      )
      .map((location) => location.trim())
      .filter(Boolean);
    if (locations.length > 0) return locations;
  }

  const fallback = getCertificateLocationForProduct(product);
  return fallback ? [fallback] : [];
}

export function getCertifiedRowId(product: EOIProduct, index: number): string {
  const id = product._id ?? product.productMongoId;
  if (id != null && String(id).trim() !== '') return String(id);
  return `${getCertifiedEoiNo(product)}-${getCertifiedUrnNo(product)}-${index}`;
}

export function getCertifiedProductMongoId(product: EOIProduct): string {
  const row = product as Record<string, unknown>;
  const id =
    product._id ??
    product.productMongoId ??
    row.id ??
    row.productId ??
    row.product_id;
  return id != null ? String(id).trim() : '';
}

export function getCertificateDownloadUrl(product: EOIProduct): string {
  const row = product as Record<string, unknown>;
  return pickTrimmedString(row.certificateDownloadUrl, row.certificate_download_url);
}

export function getCertificateZipDownloadUrl(product: EOIProduct): string {
  const row = product as Record<string, unknown>;
  return pickTrimmedString(row.certificateZipDownloadUrl, row.certificate_zip_download_url);
}

export function getPlantCertificatesListUrl(product: EOIProduct): string {
  const row = product as Record<string, unknown>;
  return pickTrimmedString(row.plantCertificatesListUrl, row.plant_certificates_list_url);
}

export function getCertifiedPlantCount(product: EOIProduct): number {
  const row = product as Record<string, unknown>;
  const units = Number(row.units ?? row.plantCount ?? row.plant_count);
  if (Number.isFinite(units) && units > 0) return units;
  if (Array.isArray(product.plants) && product.plants.length > 0) return product.plants.length;
  if (product.hpUnits != null) return Number(product.hpUnits) || 0;
  return 0;
}

export function flattenCertifiedListResult(result: EOIListResult): EOIProduct[] {
  if (result.products?.length) return result.products;
  return (result.urns ?? []).flatMap((u) => u.eois ?? []);
}

export function countCertifiedOnPage(products: EOIProduct[]): {
  active: number;
  expired: number;
} {
  let active = 0;
  let expired = 0;
  for (const p of products) {
    if (getCertifiedEoiStatus(p) === 'Expired') expired += 1;
    else if (getCertifiedEoiStatus(p) === 'Certified') active += 1;
  }
  return { active, expired };
}
