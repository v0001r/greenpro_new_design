import { eoiService, type EOIListResult, type EOIListUrnGroup, type EOIProduct } from '@/services/product.service';
import {
  buildCertifiedManufacturersFromList,
  type CertifiedHierarchyManufacturer,
} from '@/lib/vendorCertifiedProductsHierarchy';
import { getCertifiedValidTill } from '@/lib/vendorCertifiedProducts';

const EXPORT_PAGE_SIZE = 100;
const EXPORT_MAX_PAGES = 100;

export type CertifiedProductsExportOptions = {
  search?: string;
  sort?: 'asc' | 'desc';
};

export async function fetchAllCertifiedListForExport(
  options: CertifiedProductsExportOptions = {}
): Promise<EOIListResult> {
  const allUrns: EOIListUrnGroup[] = [];
  const allProducts: EOIProduct[] = [];
  let grouped = false;
  let totalPages = 1;
  let lastPagination = {
    page: 1,
    limit: EXPORT_PAGE_SIZE,
    totalCount: 0,
    totalPages: 1,
  };

  for (let page = 1; page <= totalPages && page <= EXPORT_MAX_PAGES; page += 1) {
    const result = await eoiService.getCertifiedProductList(page, EXPORT_PAGE_SIZE, {
      search: options.search?.trim() || undefined,
      sort: options.sort ?? 'desc',
    });
    grouped = result.grouped;
    lastPagination = result.pagination;
    totalPages = Math.max(1, result.pagination.totalPages);

    if (result.grouped && result.urns.length > 0) {
      allUrns.push(...result.urns);
    } else if (result.products?.length) {
      allProducts.push(...result.products);
    }

    if (!result.urns.length && !result.products?.length) break;
  }

  return {
    urns: allUrns,
    products: allProducts,
    grouped,
    pagination: {
      ...lastPagination,
      totalCount: grouped ? allUrns.length : allProducts.length,
      totalPages: Math.max(1, Math.ceil((grouped ? allUrns.length : allProducts.length) / EXPORT_PAGE_SIZE)),
    },
  };
}

export function buildCertifiedProductsExportRows(
  manufacturers: CertifiedHierarchyManufacturer[],
  readUnits: (product: EOIProduct) => number
): Record<string, string | number>[] {
  return manufacturers.flatMap((mfr) =>
    mfr.urns.flatMap((urn) =>
      urn.eois.map((eoi) => ({
        URN: urn.urn,
        'EOI No': eoi.eoiNumber,
        'Product Name': eoi.productName,
        Category: eoi.category,
        Units: readUnits(eoi.raw),
        'Valid Till': getCertifiedValidTill(eoi.raw),
        Status: eoi.status,
      }))
    )
  );
}

export async function downloadCertifiedProductsExportXlsx(
  vendorName: string,
  options: CertifiedProductsExportOptions,
  readUnits: (product: EOIProduct) => number
): Promise<number> {
  const listResult = await fetchAllCertifiedListForExport(options);
  const manufacturers = buildCertifiedManufacturersFromList(listResult, vendorName);
  const rows = buildCertifiedProductsExportRows(manufacturers, readUnits);
  if (rows.length === 0) return 0;

  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Certified Products');
  const safeDate = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `certified-products-${safeDate}.xlsx`);
  return rows.length;
}
