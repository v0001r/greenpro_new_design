import type { UncertifiedManufacturer } from "@/lib/adminProductsList";

/** Count EOI rows visible in the current filtered manufacturer tree. */
export function countAdminProductsListExportRows(
  manufacturers: ReadonlyArray<Pick<UncertifiedManufacturer, "urns">>
): number {
  let count = 0;
  for (const mfr of manufacturers) {
    for (const urn of mfr.urns ?? []) {
      count += urn.eois?.length ?? 0;
    }
  }
  return count;
}

/** True when the filtered list has nothing to export (headers-only workbook). */
export function shouldDownloadAdminProductsHeadersOnly(
  manufacturers: ReadonlyArray<UncertifiedManufacturer>,
  total?: number
): boolean {
  if (typeof total === "number" && total <= 0) return true;
  if (!manufacturers.length) return true;
  return countAdminProductsListExportRows(manufacturers) === 0;
}
