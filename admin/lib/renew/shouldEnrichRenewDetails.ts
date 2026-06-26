import {
  getRenewDetailsPrimaryRow,
  hasRenewProductPerformanceInDetails,
  type RenewDetailsShape,
} from "@/lib/renew/renewDetailsExtract";

function hasObject(value: unknown): boolean {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function hasNonEmptyArray(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

function sectionDocArrayMissing(shape: RenewDetailsShape | null | undefined, key: string): boolean {
  const row = getRenewDetailsPrimaryRow(shape);
  if (!row) return true;
  const arr = row[key];
  return !Array.isArray(arr) || arr.length === 0;
}

function hasManufacturingUnits(row: Record<string, unknown>): boolean {
  return (
    hasNonEmptyArray(row.process_mp_manufacturing_units) ||
    hasNonEmptyArray(row.process_renew_mp_manufacturing_units)
  );
}

function hasWasteUnits(row: Record<string, unknown>): boolean {
  return (
    hasNonEmptyArray(row.process_wm_manufacturing_units) ||
    hasNonEmptyArray(row.process_renew_wm_manufacturing_units)
  );
}

function readStringField(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  for (const parent of ["process_manufacturing", "process_waste_management", "process_innovation"]) {
    const nested = row[parent];
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) continue;
    for (const key of keys) {
      const inner = (nested as Record<string, unknown>)[key];
      if (typeof inner === "string" && inner.trim()) return inner.trim();
    }
  }
  return "";
}

/**
 * Enrich when details are missing section payloads, document buckets, or unit arrays.
 * Stub section objects alone are not enough — backend often returns `{}` without joined data.
 */
export function shouldEnrichRenewDetails(details: RenewDetailsShape | null | undefined): boolean {
  const row = getRenewDetailsPrimaryRow(details);
  if (!row) return true;

  if (!hasRenewProductPerformanceInDetails(details)) return true;
  if (sectionDocArrayMissing(details, "product_performance_documents")) return true;

  const hasManufacturingSection =
    hasObject(row.process_manufacturing) ||
    readStringField(row, ["beyondTheFenceInitiatives", "measuresImplemented"]) !== "" ||
    hasManufacturingUnits(row);
  if (!hasManufacturingSection) return true;
  if (!hasManufacturingUnits(row)) return true;
  if (sectionDocArrayMissing(details, "process_manufacturing_documents")) return true;

  const hasWasteSection =
    hasObject(row.process_waste_management) ||
    readStringField(row, ["wmImplementationDetails"]) !== "" ||
    hasWasteUnits(row);
  if (!hasWasteSection) return true;
  if (!hasWasteUnits(row)) return true;
  if (sectionDocArrayMissing(details, "process_waste_management_documents")) return true;

  if (sectionDocArrayMissing(details, "process_innovation_documents")) return true;

  return false;
}
