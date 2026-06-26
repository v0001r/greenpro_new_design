import {
  getRenewDetailsPrimaryRow,
  type RenewDetailsShape,
} from '@/lib/renew/renewDetailsExtract';

function hasObject(value: unknown): boolean {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function hasNonEmptyArray(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

/**
 * Backend joined details include section keys even when values are empty.
 * Skip client-side enrichment (4 extra GETs) when all renew sections are present.
 */
export function shouldEnrichRenewDetails(details: RenewDetailsShape | null | undefined): boolean {
  const row = getRenewDetailsPrimaryRow(details);
  if (!row) return true;

  const hasPerformance =
    hasObject(row.product_performance) ||
    hasObject(row.productPerformance) ||
    hasNonEmptyArray(row.product_performance_test_reports);

  const hasManufacturing =
    hasObject(row.process_manufacturing) ||
    hasNonEmptyArray(row.process_mp_manufacturing_units) ||
    hasNonEmptyArray(row.process_renew_mp_manufacturing_units);

  const hasWaste =
    hasObject(row.process_waste_management) ||
    hasNonEmptyArray(row.process_wm_manufacturing_units) ||
    hasNonEmptyArray(row.process_renew_wm_manufacturing_units);

  const hasInnovation = hasObject(row.process_innovation);

  return !(hasPerformance && hasManufacturing && hasWaste && hasInnovation);
}
