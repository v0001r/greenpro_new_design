import type { EOIListResult, EOIListUrnGroup, EOIProduct } from '@/services/product.service';
import {
  formatCertifiedDate,
  getCertifiedCategoryName,
  getCertifiedEoiNo,
  getCertifiedEoiStatus,
  getCertifiedProductDetails,
  getCertifiedRowId,
} from '@/lib/vendorCertifiedProducts';

export type CertifiedHierarchyEoiStatus =
  | 'Pending'
  | 'Certified'
  | 'Rejected'
  | 'Submitted'
  | 'Expired';

export type CertifiedHierarchyUrnStatus = 'Active' | 'Pending' | 'Inactive';

export type CertifiedHierarchyEoi = {
  id: string;
  eoiNumber: string;
  clientName: string;
  productName: string;
  productDetails: string;
  category: string;
  sector: string;
  date: string;
  status: CertifiedHierarchyEoiStatus;
  phone: string;
  email: string;
  location: string;
  state: string;
  city: string;
  /** Original API row for drawers */
  raw: EOIProduct;
};

export type CertifiedHierarchyUrn = {
  urn: string;
  createdDate: string;
  createdDateIso: string;
  status: CertifiedHierarchyUrnStatus;
  totalEoi: number;
  eois: CertifiedHierarchyEoi[];
};

export type CertifiedHierarchyManufacturer = {
  id: string;
  name: string;
  totalUrns: number;
  totalEois: number;
  urns: CertifiedHierarchyUrn[];
};

export function certifiedUrnExpandKey(manufacturerId: string, urn: string): string {
  const m = manufacturerId.trim() || 'vendor';
  const u = urn.trim() || 'unknown-urn';
  return `${m}::${u}`;
}

function getDateField(product: EOIProduct): string {
  return product.addedOn || product.createdAt || product.createdDate || '';
}

function mapEoiStatusLabel(label: ReturnType<typeof getCertifiedEoiStatus>): CertifiedHierarchyEoiStatus {
  if (label === 'Certified') return 'Certified';
  if (label === 'Expired') return 'Expired';
  if (label === 'Submitted') return 'Submitted';
  if (label === 'Rejected') return 'Rejected';
  return 'Pending';
}

function mapUrnStatus(status: EOIListUrnGroup['status']): CertifiedHierarchyUrnStatus {
  if (status === 'Active' || status === 'Inactive' || status === 'Pending') return status;
  if (status === 'Rejected') return 'Inactive';
  return 'Pending';
}

function readProductStatusCode(product: EOIProduct): number {
  const code = Number(product.productStatus ?? product.product_status ?? product.status);
  return Number.isFinite(code) ? code : -1;
}

function isActiveCertifiedProduct(product: EOIProduct): boolean {
  return readProductStatusCode(product) === 2;
}

export function mapEoiProductToHierarchyEoi(product: EOIProduct, index: number): CertifiedHierarchyEoi {
  const sector = String(
    product.sectorName ?? product.sector ?? product.sector_name ?? ''
  ).trim();
  const clientName = String(product.clientName ?? '').trim();
  return {
    id: getCertifiedRowId(product, index),
    eoiNumber: getCertifiedEoiNo(product),
    // For vendor certified view we do NOT fall back to manufacturer/vendor name.
    // If client name is missing, show a dash instead of vendor name.
    clientName: clientName || '—',
    productName: product.productName || '—',
    productDetails: getCertifiedProductDetails(product),
    category: getCertifiedCategoryName(product),
    sector,
    date: formatCertifiedDate(getDateField(product)),
    status: mapEoiStatusLabel(getCertifiedEoiStatus(product)),
    phone: String(product.phone ?? '').trim(),
    email: String(product.email ?? '').trim(),
    location: String(product.location ?? '').trim(),
    state: String(product.state ?? product.stateName ?? '').trim(),
    city: String(product.city ?? '').trim(),
    raw: product,
  };
}

function mapUrnGroupToHierarchy(group: EOIListUrnGroup, manufacturerName: string): CertifiedHierarchyUrn {
  const urn = group.urn?.trim() || '—';
  const eois = (group.eois ?? []).filter(isActiveCertifiedProduct).map((e, idx) => {
    const row = mapEoiProductToHierarchyEoi(
      {
        ...e,
        urnNo: e.urnNo || urn,
        manufacturerName: e.manufacturerName || manufacturerName,
      },
      idx
    );
    return row;
  });
  return {
    urn,
    createdDate: group.createdDate || '—',
    createdDateIso: group.createdDateIso || '',
    status: mapUrnStatus(group.status),
    totalEoi: group.totalEoi || eois.length,
    eois,
  };
}

function groupFlatProductsByUrn(products: EOIProduct[]): EOIListUrnGroup[] {
  const byUrn = new Map<string, EOIProduct[]>();
  for (const p of products.filter(isActiveCertifiedProduct)) {
    const urn = String(p.urnNo ?? p.urnNumber ?? '').trim() || '—';
    const list = byUrn.get(urn) ?? [];
    list.push(p);
    byUrn.set(urn, list);
  }
  return Array.from(byUrn.entries()).map(([urn, eois]) => {
    const created = getDateField(eois[0]);
    return {
      urn,
      createdDate: formatCertifiedDate(created),
      createdDateIso: created,
      status: 'Active' as const,
      totalEoi: eois.length,
      eois,
    };
  });
}

export function buildCertifiedManufacturersFromList(
  result: EOIListResult,
  vendorName: string
): CertifiedHierarchyManufacturer[] {
  const urnGroups =
    result.grouped && result.urns?.length
      ? result.urns
      : groupFlatProductsByUrn(result.products ?? []);

  if (urnGroups.length === 0) return [];

  const displayName =
    vendorName.trim() ||
    String(urnGroups[0]?.eois?.[0]?.manufacturerName ?? '').trim() ||
    'My organization';

  const urns = urnGroups
    .map((g) => mapUrnGroupToHierarchy(g, displayName))
    .filter((u) => u.eois.length > 0);
  const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);

  return [
    {
      id: 'vendor-certified',
      name: displayName,
      totalUrns: urns.length,
      totalEois,
      urns,
    },
  ];
}
