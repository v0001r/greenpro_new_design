import type {
  RenewListResult,
  RenewListUrnGroup,
  RenewProduct,
  UrnProductDetailsResponseItem,
} from '@/services/product.service';
import {
  getCertifiedProductDetails,
  getCertifiedProductDetailsFromUrnItem,
} from '@/lib/vendorCertifiedProducts';

export type RenewHierarchyEoiStatus = 'Pending' | 'Submitted' | 'Certified' | 'Rejected' | 'Expired';

export type RenewHierarchyUrnStatus = 'Active' | 'Pending' | 'Submitted';

export type RenewHierarchyEoi = {
  id: string;
  eoiNumber: string;
  productName: string;
  category: string;
  date: string;
  validTill: string;
  units: number;
  status: RenewHierarchyEoiStatus;
  raw: RenewProduct;
};

export type RenewHierarchyUrn = {
  urn: string;
  createdDate: string;
  createdDateIso: string;
  status: RenewHierarchyUrnStatus;
  totalEoi: number;
  eois: RenewHierarchyEoi[];
};

export type RenewHierarchyManufacturer = {
  id: string;
  name: string;
  totalUrns: number;
  totalEois: number;
  urns: RenewHierarchyUrn[];
};

export function renewUrnExpandKey(manufacturerId: string, urn: string): string {
  const m = manufacturerId.trim() || 'vendor';
  const u = urn.trim() || 'unknown-urn';
  return `${m}::${u}`;
}

function formatDate(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function getCategoryName(product: RenewProduct): string {
  if (product.category?.categoryName) return product.category.categoryName;
  if (product.category?.name) return product.category.name;
  if (product.category?.category_name) return product.category.category_name;
  if (product.categoryName) return product.categoryName;
  if (product.category_name) return product.category_name;
  return '—';
}

function getEoiNo(product: RenewProduct): string {
  return product.eoi_no || product.eoiNo || product.eoiNumber || product.ediNo || '—';
}

function getProductName(product: RenewProduct): string {
  return product.product_name || product.productName || '—';
}

function getDateField(product: RenewProduct): string {
  return product.created_date || product.createdAt || product.addedOn || '';
}

function getValidTill(product: RenewProduct): string {
  return product.validtill_date || product.validTillDate || product.valid_till || '';
}

function readRenewProductEoiNo(product: RenewProduct): string {
  return String(
    product.eoi_no || product.eoiNo || product.eoiNumber || product.ediNo || ''
  ).trim();
}

function readRenewProductCreatedTime(product: RenewProduct): number {
  const raw = product.created_date || product.createdAt || product.addedOn || '';
  const t = Date.parse(String(raw));
  return Number.isFinite(t) ? t : 0;
}

function readRenewProductId(product: RenewProduct): number {
  const n = Number(product.product_id ?? product.productId ?? 0);
  return Number.isFinite(n) ? n : 0;
}

/** Bulk-upload / registration order: oldest created first (FIFO). */
export function compareRenewProductsFifo(a: RenewProduct, b: RenewProduct): number {
  const timeDelta = readRenewProductCreatedTime(a) - readRenewProductCreatedTime(b);
  if (timeDelta !== 0) return timeDelta;
  return readRenewProductId(a) - readRenewProductId(b);
}

export function getRenewProductDescription(product: RenewProduct): string {
  return getCertifiedProductDetails(product as Parameters<typeof getCertifiedProductDetails>[0]);
}

export function getRenewProductManufacturingUnits(product: RenewProduct): number {
  const row = product as Record<string, unknown>;
  const plantCount = product.plantCount ?? product.plant_count;
  if (plantCount !== undefined && plantCount !== null && Number.isFinite(Number(plantCount))) {
    const n = Number(plantCount);
    if (n > 0) return n;
  }
  const unitCount = product.unit_count ?? product.unitCount;
  if (unitCount !== undefined && unitCount !== null && Number.isFinite(Number(unitCount))) {
    const n = Number(unitCount);
    if (n > 0) return n;
  }
  if (product.hpUnits !== undefined && product.hpUnits !== null) {
    const n = Number(product.hpUnits);
    if (n > 0) return n;
  }
  if (Array.isArray(product.plants) && product.plants.length > 0) {
    return product.plants.length;
  }
  if (product.manufacturingUnits !== undefined && product.manufacturingUnits !== null) {
    const n = Number(product.manufacturingUnits);
    if (n > 0) return n;
  }
  if (product.mfUnits !== undefined && product.mfUnits !== null) {
    const n = Number(product.mfUnits);
    if (n > 0) return n;
  }

  const nested = row.product_details;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    const block = nested as Record<string, unknown>;
    const nestedCount = block.plantCount ?? block.plant_count ?? block.hpUnits;
    if (nestedCount != null && Number.isFinite(Number(nestedCount)) && Number(nestedCount) > 0) {
      return Number(nestedCount);
    }
    if (Array.isArray(block.plants) && block.plants.length > 0) {
      return block.plants.length;
    }
  }

  return 0;
}

export function getRenewProductManufacturingUnitsFromUrnItem(
  item: UrnProductDetailsResponseItem | null | undefined,
  eoiNo?: string
): number {
  if (!item) return 0;
  const target = String(eoiNo ?? '').trim();

  if (Array.isArray(item.plants) && item.plants.length > 0) {
    if (!target) return item.plants.length;
    const matched = item.plants.filter((p) => String(p.eoiNo ?? p.eoi_no ?? '').trim() === target);
    if (matched.length > 0) return matched.length;
  }

  const list = item.product_details_list;
  if (Array.isArray(list) && target) {
    for (const row of list) {
      const rowEoi = String(row.eoiNo ?? row.eoi_no ?? '').trim();
      if (rowEoi !== target) continue;
      const pc = row.plantCount ?? (row as Record<string, unknown>).plant_count;
      if (pc != null && Number.isFinite(Number(pc)) && Number(pc) > 0) {
        return Number(pc);
      }
    }
  }

  const pd = item.product_details;
  if (pd && (!target || String(pd.eoiNo ?? pd.eoi_no ?? '').trim() === target)) {
    if (pd.plantCount != null && Number(pd.plantCount) > 0) return Number(pd.plantCount);
  }

  return 0;
}

export function enrichRenewHierarchyEoiFromUrnDetails(
  eoi: RenewHierarchyEoi,
  urnItem: UrnProductDetailsResponseItem | null | undefined
): RenewHierarchyEoi {
  if (!urnItem) return eoi;

  const description =
    getRenewProductDescription(eoi.raw) ||
    getCertifiedProductDetailsFromUrnItem(urnItem, eoi.eoiNumber);
  const listUnits = getRenewProductManufacturingUnits(eoi.raw);
  const urnUnits = getRenewProductManufacturingUnitsFromUrnItem(urnItem, eoi.eoiNumber);
  const units = listUnits > 0 ? listUnits : urnUnits;

  const mergedRaw: RenewProduct = { ...eoi.raw };
  if (description) {
    mergedRaw.productDetails = description;
    mergedRaw.description = description;
  }
  if (units > 0) {
    mergedRaw.plantCount = units;
    mergedRaw.unit_count = units;
  }
  if (Array.isArray(urnItem.plants) && urnItem.plants.length > 0) {
    const target = readRenewProductEoiNo(eoi.raw) || eoi.eoiNumber;
    const eoiPlants = urnItem.plants.filter(
      (p) => String(p.eoiNo ?? p.eoi_no ?? '').trim() === target
    );
    if (eoiPlants.length > 0) mergedRaw.plants = eoiPlants;
  }

  return {
    ...eoi,
    units,
    raw: mergedRaw,
  };
}

function getUnits(product: RenewProduct): number {
  return getRenewProductManufacturingUnits(product);
}

function mapEoiStatus(product: RenewProduct): RenewHierarchyEoiStatus {
  const n = Number(product.product_status ?? product.productStatus ?? product.status);
  if (n === 2) return 'Certified';
  if (n === 3) return 'Rejected';
  if (n === 4) return 'Expired';
  if (n === 1) return 'Submitted';
  return 'Pending';
}

function mapUrnStatus(group: RenewListUrnGroup): RenewHierarchyUrnStatus {
  const label = group.status;
  if (label === 'Active' || label === 'Pending') return label;
  const n = Number(group.urnStatus ?? group.urn_status);
  if (n >= 13) return 'Submitted';
  if (n === 12) return 'Pending';
  return 'Active';
}

function mapRenewProductToEoi(product: RenewProduct, index: number): RenewHierarchyEoi {
  return {
    id: String(product.product_id || product._id || `renew-eoi-${index}`),
    eoiNumber: getEoiNo(product),
    productName: getProductName(product),
    category: getCategoryName(product),
    date: formatDate(getDateField(product)),
    validTill: formatDate(getValidTill(product)),
    units: getUnits(product),
    status: mapEoiStatus(product),
    raw: product,
  };
}

function mapUrnGroup(group: RenewListUrnGroup): RenewHierarchyUrn {
  const sorted = [...(group.eois ?? [])].sort(compareRenewProductsFifo);
  const eois = sorted.map((p, idx) => mapRenewProductToEoi(p, idx));
  return {
    urn: group.urn,
    createdDate: group.createdDate || '—',
    createdDateIso: group.createdDateIso || '',
    status: mapUrnStatus(group),
    totalEoi: group.totalEoi || eois.length,
    eois,
  };
}

export function buildRenewManufacturersFromList(
  result: RenewListResult,
  vendorName: string
): RenewHierarchyManufacturer[] {
  if (result.urns.length === 0) return [];
  const urnGroups = result.urns;

  const displayName = vendorName.trim() || 'My organization';
  const urns = urnGroups.map(mapUrnGroup);
  const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);

  return [
    {
      id: 'vendor-renew',
      name: displayName,
      totalUrns: urns.length,
      totalEois,
      urns,
    },
  ];
}
