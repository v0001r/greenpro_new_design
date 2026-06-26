/**
 * Optional request fields for POST /api/admin/products/list and POST /api/admin/products/export.
 * Backend may ignore unknown keys until supported; keeps list + export aligned when implemented.
 */

export type UncertifiedProductsUrnFilter = "Pending" | "Submitted";

/** Maps UI filter chips to URN row labels returned by the list API (`UncertifiedUrn.status`). */
export function uncertifiedUrnStatusLabelsForApi(
  statusFilter: UncertifiedProductsUrnFilter[]
): string[] | undefined {
  if (!statusFilter.length) return undefined;
  const labels: string[] = [];
  if (statusFilter.includes("Pending")) labels.push("Pending");
  if (statusFilter.includes("Submitted")) {
    labels.push("Active");
    labels.push("Submitted");
  }
  return labels.length ? labels : undefined;
}

/** Some backends only bind snake_case on list/export DTOs — mirror camelCase fields. */
export function mirrorAdminProductsFilterKeysForApi(payload: Record<string, unknown>): void {
  const labels = payload.urnStatusLabels;
  if (Array.isArray(labels) && labels.length > 0) {
    payload.urn_status_labels = labels;
  }
  const cat = payload.categoryId;
  if (typeof cat === "string" && cat.trim()) {
    payload.category_id = cat.trim();
  }
  const sectorId = payload.sectorId;
  if (typeof sectorId === "string" && sectorId.trim()) {
    payload.sector_id = sectorId.trim();
  }
  const sectorIds = payload.sectorIds;
  if (Array.isArray(sectorIds) && sectorIds.length > 0) {
    payload.sector_ids = sectorIds;
  }
  const st = payload.state;
  if (typeof st === "string" && st.trim()) {
    payload.state_name = st.trim();
  }
  const city = payload.city;
  if (typeof city === "string" && city.trim()) {
    payload.city_name = city.trim();
  }
  const countryId = payload.countryId;
  if (typeof countryId === "string" && countryId.trim()) {
    payload.country_id = countryId.trim();
  }
  const stateIds = payload.stateIds;
  if (Array.isArray(stateIds) && stateIds.length > 0) {
    payload.state_ids = stateIds;
  }
  const stateNames = payload.stateNames;
  if (Array.isArray(stateNames) && stateNames.length > 0) {
    payload.state_names = stateNames;
  }
  const categoryIds = payload.categoryIds;
  if (Array.isArray(categoryIds) && categoryIds.length > 0) {
    payload.category_ids = categoryIds;
  }
  const manufacturerIds = payload.manufacturerIds;
  if (Array.isArray(manufacturerIds) && manufacturerIds.length > 0) {
    payload.manufacturer_ids = manufacturerIds;
  }
  const validTillDate = payload.validTillDate;
  if (typeof validTillDate === "string" && validTillDate.trim()) {
    const date = validTillDate.trim();
    payload.valid_till_date = date;
    payload.validtillDate = date;
    payload.validtill_date = date;
    payload.validTill = date;
    payload.valid_till = date;
    const monthYear = date.match(/^(\d{4})-(\d{2})$/);
    if (monthYear) {
      payload.validTillYear = monthYear[1];
      payload.validTillMonth = monthYear[2];
      payload.valid_till_year = monthYear[1];
      payload.valid_till_month = monthYear[2];
    }
  }
}

export function appendAdminProductsDateRange(
  payload: Record<string, unknown>,
  fromDate: string,
  toDate: string
): void {
  const from = fromDate.trim();
  const to = toDate.trim();
  if (from) payload.from = from;
  if (to) payload.to = to;
}
