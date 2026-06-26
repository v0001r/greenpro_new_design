/**
 * Client-side empty export for admin products list/export when the API returns no rows.
 * Column titles align with `admin/docs/products-excel-export-simple-prompt.md` (backend export).
 */
import * as XLSX from "xlsx";
import { downloadBlobInBrowser } from "@/lib/adminBrowserFileDownload";

export const ADMIN_PRODUCTS_EXPORT_HEADER_ROW: readonly string[] = [
  "URN No",
  "EOI No",
  "Product Name",
  "Category Name",
  "Manufacturer Name",
  "Product Status Label",
];

const DEFAULT_EXPORT_FILE_NAME = "products_export.xlsx";

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** True when the API indicates there is nothing to export (client should fall back to headers-only file). */
export function isAdminProductsExportNoDataMessage(message: unknown): boolean {
  const text = String(message ?? "").trim().toLowerCase();
  if (!text) return false;
  return (
    /no (rows?|records?|data|products?|results?|entries|manufacturers?)/.test(text) ||
    /nothing to export/.test(text) ||
    /no.*to export/.test(text) ||
    /empty.*export/.test(text) ||
    /export.*empty/.test(text) ||
    /not found/.test(text) ||
    /matching your criteria/.test(text) ||
    /no matching/.test(text)
  );
}

/** Build a headers-only workbook blob for admin product exports. */
export function buildEmptyAdminProductsExportBlob(): Blob {
  const ws = XLSX.utils.aoa_to_sheet([Array.from(ADMIN_PRODUCTS_EXPORT_HEADER_ROW)]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return new Blob([bytes], { type: XLSX_MIME });
}

/** Writes a one-row (headers only) workbook and triggers a browser download. */
export function downloadEmptyAdminProductsExportXlsx(
  fileName: string = DEFAULT_EXPORT_FILE_NAME
): void {
  downloadBlobInBrowser(buildEmptyAdminProductsExportBlob(), fileName);
}
