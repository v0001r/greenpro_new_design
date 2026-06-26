import * as XLSX from "xlsx";
import { api } from "@/lib/api";
import { ADMIN_NO_DATA_TO_EXPORT_MESSAGE } from "@/lib/adminExportToast";
import {
  ADMIN_PRODUCTS_EXPORT_HEADER_ROW,
} from "@/lib/adminProductsEmptyExport";
import type {
  AdminProductsListResponse,
  UncertifiedEoi,
  UncertifiedManufacturer,
  UncertifiedUrn,
} from "@/lib/adminProductsList";
import { parseAdminProductsListResponse } from "@/lib/adminProductsList";
import {
  countUncertifiedExportRows,
  filterUncertifiedManufacturersForDisplay,
  type UncertifiedProductsListClientFilterInput,
} from "@/lib/uncertifiedProductsListClientFilter";

const DEFAULT_FILE_NAME = "uncertified_products_export.xlsx";

/** Page size when paginating list API for export (manufacturer groups per request). */
export const UNCERTIFIED_PRODUCTS_EXPORT_PAGE_SIZE = 200;
/** Safety cap so a buggy API cannot loop forever. */
export const UNCERTIFIED_PRODUCTS_EXPORT_MAX_PAGES = 500;

export type UncertifiedProductsListPagePayload = (
  page: number,
  limit: number
) => Record<string, unknown>;

/** Fetches every list page for the current API filters before client-side URN/status narrowing. */
export async function fetchAllUncertifiedManufacturersForExport(
  buildPagePayload: UncertifiedProductsListPagePayload
): Promise<UncertifiedManufacturer[]> {
  const out: UncertifiedManufacturer[] = [];
  let totalPages = 1;

  for (
    let page = 1;
    page <= totalPages && page <= UNCERTIFIED_PRODUCTS_EXPORT_MAX_PAGES;
    page += 1
  ) {
    const { data } = await api.post<AdminProductsListResponse>(
      "/api/admin/products/list",
      buildPagePayload(page, UNCERTIFIED_PRODUCTS_EXPORT_PAGE_SIZE),
      { skipAdminActionLock: true }
    );
    if (data?.success === false) {
      throw new Error(data.message || "Failed to load products for export");
    }
    const parsed = parseAdminProductsListResponse(data);
    out.push(...parsed.manufacturers);
    totalPages = Math.max(
      1,
      Math.ceil(parsed.total / UNCERTIFIED_PRODUCTS_EXPORT_PAGE_SIZE)
    );
    if (parsed.manufacturers.length === 0) break;
  }

  return out;
}

function eoiToExportRow(
  manufacturerName: string,
  urn: UncertifiedUrn,
  eoi: UncertifiedEoi
): string[] {
  return [
    urn.urn,
    eoi.eoiNumber,
    eoi.productName || "",
    eoi.category || "",
    manufacturerName || eoi.clientName || "",
    eoi.status || "",
  ];
}

export function buildUncertifiedProductsExportRows(
  manufacturers: UncertifiedManufacturer[]
): string[][] {
  const rows: string[][] = [Array.from(ADMIN_PRODUCTS_EXPORT_HEADER_ROW)];
  for (const mfr of manufacturers) {
    for (const urn of mfr.urns) {
      for (const eoi of urn.eois) {
        rows.push(eoiToExportRow(mfr.name, urn, eoi));
      }
    }
  }
  return rows;
}

export function downloadUncertifiedProductsFilteredExportXlsx(
  manufacturers: UncertifiedManufacturer[],
  fileName: string = DEFAULT_FILE_NAME
): void {
  const rows = buildUncertifiedProductsExportRows(manufacturers);
  if (rows.length <= 1) {
    throw new Error(ADMIN_NO_DATA_TO_EXPORT_MESSAGE);
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  XLSX.writeFile(wb, fileName);
}

export function filterAndCountUncertifiedProductsForExport(
  manufacturers: UncertifiedManufacturer[],
  filters: UncertifiedProductsListClientFilterInput
): { manufacturers: UncertifiedManufacturer[]; rowCount: number } {
  const filtered = filterUncertifiedManufacturersForDisplay(manufacturers, filters);
  return { manufacturers: filtered, rowCount: countUncertifiedExportRows(filtered) };
}
