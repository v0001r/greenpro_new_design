export function isPlantDetailRow(row: Record<string, unknown>): boolean {
  const hasPlantId = row.productPlantId != null || row.product_plant_id != null;
  const hasPlantFields = Boolean(row.plantName ?? row.plant_name ?? row.plantLocation ?? row.plant_location);
  const hasProductFields =
    row.productName != null ||
    row.product_name != null ||
    row.product_details != null ||
    row.productDetails != null ||
    row.product_status != null ||
    row.productStatus != null;
  if (hasPlantId) return true;
  if (hasPlantFields && !hasProductFields) return true;
  return false;
}

export function isProductDetailRow(row: Record<string, unknown>): boolean {
  if (isPlantDetailRow(row) && !row.product_details && !row.productDetails) {
    const hasProductName = Boolean(row.productName ?? row.product_name);
    if (!hasProductName) return false;
  }
  if (row.product_details != null || row.productDetails != null) return true;
  return Boolean(row.productName ?? row.product_name ?? row.eoiNo ?? row.eoi_no);
}

export function isPlantArray(rows: unknown): rows is Array<Record<string, unknown>> {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  const sample = rows.filter((r) => r && typeof r === 'object').slice(0, 3) as Array<
    Record<string, unknown>
  >;
  if (sample.length === 0) return false;
  return sample.every(isPlantDetailRow);
}

export function hasDisplayablePlantData(row: Record<string, unknown>): boolean {
  const name = String(row.plantName ?? row.plant_name ?? row.name ?? '').trim();
  const location = String(row.plantLocation ?? row.plant_location ?? row.location ?? row.city ?? '').trim();
  return Boolean(name || location);
}

export function normalizePlantRow(row: Record<string, unknown>): Record<string, unknown> {
  const city = String(row.city ?? '').trim();
  const state = String(row.stateName ?? row.state_name ?? row.state ?? '').trim();
  const country = String(row.countryName ?? row.country_name ?? '').trim();
  const locationParts = [String(row.plantLocation ?? row.plant_location ?? '').trim(), city, state, country]
    .filter(Boolean);
  const plantLocation =
    locationParts.length > 0 ? locationParts.join(', ') : undefined;

  return {
    eoiNo: row.eoiNo ?? row.eoi_no ?? row.eoiNumber,
    plantName: row.plantName ?? row.plant_name ?? row.name,
    plantLocation,
    stateName: state || undefined,
    productPlantId: row.productPlantId ?? row.product_plant_id,
  };
}
