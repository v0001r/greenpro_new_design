/**
 * Vendor manufacturing unit tables show fewer rows than admin read-only view.
 * Calculated totals (SEC, renewable kCal, etc.) are still computed on save.
 */

/** Energy Consumption Details — vendor enters rows 1–13; admin also shows 14–16. */
export const VENDOR_MANUFACTURING_ECD_MAX_ROW = 13;

/** Water Consumption Details — matches admin (4 rows including reduction %). */
export const VENDOR_MANUFACTURING_WCD_MAX_ROW = 4;

/** Onsite renewable sources — vendor enters 5 source rows; admin also shows total kCal row. */
export const VENDOR_MANUFACTURING_ONSITE_RE_MAX_ROW = 5;

/** Offsite renewable — vendor enters GRID kWh only; admin also shows kCal total row. */
export const VENDOR_MANUFACTURING_OFFSITE_MAX_ROW = 1;

export function isVendorManufacturingEcdRowVisible(sno: number): boolean {
  return sno >= 1 && sno <= VENDOR_MANUFACTURING_ECD_MAX_ROW;
}
