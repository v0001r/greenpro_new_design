/**
 * Manufacturing process helpers for vendor URN details.
 * After admin resend, APIs may return historical unit rows — keep latest meaningful row per plant.
 */

export type ManufacturingUnitLike = {
  _id?: string;
  unitName?: string;
  urnNo?: string;
  renewableEnergyUtilization?: string;
  ecdYear1?: string;
  ecdYear2?: string;
  ecdYear3?: string;
  ecdProductionYear1?: number;
  ecdProductionYear2?: number;
  ecdProductionYear3?: number;
  processMpManufacturingUnitId?: string | number;
  process_mp_manufacturing_unit_id?: string | number;
  processWmManufacturingUnitId?: string | number;
  process_wm_manufacturing_unit_id?: string | number;
  processWasteManufacturingUnitId?: string | number;
  process_waste_manufacturing_unit_id?: string | number;
  createdDate?: string;
  updatedDate?: string;
};

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (value == null || value === "") continue;
    return String(value).trim();
  }
  return "";
}

function parseMs(value: unknown): number {
  if (value == null || value === "") return 0;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

/**
 * Numeric DB id for a waste-management manufacturing unit (vendor + admin API shapes).
 */
export function getWasteManagementUnitDbId(unit: unknown): number | undefined {
  if (unit == null || typeof unit !== 'object') return undefined;
  const u = unit as ManufacturingUnitLike;
  const rec = unit as Record<string, unknown>;
  const n = Number(
    u.processWmManufacturingUnitId ??
      u.process_wm_manufacturing_unit_id ??
      rec.processWmManufacturingUnitId ??
      rec.process_wm_manufacturing_unit_id ??
      rec.processRenewWmManufacturingUnitId ??
      rec.process_renew_wm_manufacturing_unit_id ??
      rec.processWasteManufacturingUnitId ??
      rec.process_waste_manufacturing_unit_id
  );
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

function wmUnitNumericId(unit: ManufacturingUnitLike): number {
  return getWasteManagementUnitDbId(unit) ?? 0;
}

/**
 * Stable list order for Waste Management manufacturing units after dedupe.
 * Map/dedupe iteration order is not guaranteed to match vendor add order; sort by WM DB id then created time.
 */
export function sortWasteManagementUnitsStableOrder<T extends ManufacturingUnitLike>(units: T[]): T[] {
  return [...units].sort((a, b) => {
    const idA = wmUnitNumericId(a);
    const idB = wmUnitNumericId(b);
    if (idA !== idB) return idA - idB;
    const recA = a as Record<string, unknown>;
    const recB = b as Record<string, unknown>;
    const tA = parseMs(a.createdDate ?? recA.created_date) || parseMs(a.updatedDate ?? recA.updated_date);
    const tB = parseMs(b.createdDate ?? recB.created_date) || parseMs(b.updatedDate ?? recB.updated_date);
    if (tA !== tB) return tA - tB;
    const nameA = pickString(a.unitName, recA.unit_name);
    const nameB = pickString(b.unitName, recB.unit_name);
    return nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
  });
}

function unitNumericId(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  const n = Number(
    unit.processMpManufacturingUnitId ??
      unit.process_mp_manufacturing_unit_id ??
      rec.processMpManufacturingUnitId ??
      rec.process_mp_manufacturing_unit_id
  );
  return Number.isFinite(n) ? n : 0;
}

function unitFreshness(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  const idPart = unitNumericId(unit) * 1_000_000_000_000;
  const updated = parseMs(unit.updatedDate ?? rec.updated_date);
  const created = parseMs(unit.createdDate ?? rec.created_date);
  return idPart + (updated || created);
}

function hasSubstantiveManufacturingData(unit: ManufacturingUnitLike): boolean {
  const rec = unit as Record<string, unknown>;
  const name = pickString(unit.unitName, rec.unit_name);
  const prod =
    Number(unit.ecdProductionYear3 ?? rec.ecd_production_year3 ?? 0) ||
    Number(unit.ecdProductionYear2 ?? rec.ecd_production_year2 ?? 0) ||
    Number(unit.ecdProductionYear1 ?? rec.ecd_production_year1 ?? 0) ||
    Number(unit.ecdElectricYear3 ?? rec.ecd_electric_year3 ?? 0);
  return Boolean(name) || prod > 0;
}

/** Prefer named / filled-in rows over empty shells from older submits. */
function unitQualityScore(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  let score = unitFreshness(unit);
  const name = pickString(unit.unitName, rec.unit_name);
  if (name) score += 2e18;
  const prod =
    Number(unit.ecdProductionYear3 ?? rec.ecd_production_year3 ?? 0) ||
    Number(unit.ecdProductionYear2 ?? rec.ecd_production_year2 ?? 0) ||
    Number(unit.ecdProductionYear1 ?? rec.ecd_production_year1 ?? 0);
  if (prod > 0) score += 1e15;
  return score;
}

export function manufacturingUnitLogicalKey(unit: ManufacturingUnitLike): string {
  const rec = unit as Record<string, unknown>;
  const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
  const name = pickString(unit.unitName, rec.unit_name).toLowerCase();
  return `${urn}|${name || "__unnamed__"}`;
}

/**
 * Dedupe key for manufacturing-process units:
 * - Named rows: merge by URN + unit name (latest resubmit wins) — see tests.
 * - Saved unnamed rows: one key per DB id so multiple blank-name plants are not collapsed.
 * - Unsaved shells (no id): legacy `manufacturingUnitLogicalKey` bucket.
 */
function manufacturingProcessDedupeKey(unit: ManufacturingUnitLike): string {
  const rec = unit as Record<string, unknown>;
  const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
  const name = pickString(unit.unitName, rec.unit_name).toLowerCase();
  if (name) {
    return `name:${urn}|${name}`;
  }
  const idNum = unitNumericId(unit);
  if (idNum > 0) {
    return `unnamed:${urn}|id:${idNum}`;
  }
  const mongoId = pickString(rec._id);
  if (mongoId) {
    return `unnamed:${urn}|mongo:${mongoId}`;
  }
  return `shell:${manufacturingUnitLogicalKey(unit)}`;
}

function hazardousWasteYearTriple(unit: ManufacturingUnitLike): [string, string, string] {
  const rec = unit as Record<string, unknown>;
  return [
    pickString(rec.hazardousWasteYear1, rec.hazardous_waste_year1),
    pickString(rec.hazardousWasteYear2, rec.hazardous_waste_year2),
    pickString(rec.hazardousWasteYear3, rec.hazardous_waste_year3),
  ];
}

/** True when this row looks like a waste-management manufacturing unit (not MP-only). */
function looksLikeWmManufacturingUnitRow(unit: ManufacturingUnitLike): boolean {
  if (wmUnitNumericId(unit) > 0) return true;
  const rec = unit as Record<string, unknown>;
  const [y1, y2, y3] = hazardousWasteYearTriple(unit);
  if (y1 || y2 || y3) return true;
  if (rec.hazardousWasteProductionUnit != null || rec.hazardous_waste_production_unit != null) return true;
  if (rec.nonHazardousWasteProductionUnit != null || rec.non_hazardous_waste_production_unit != null) return true;
  if (rec.hazardousWasteQuantityUnit != null || rec.hazardous_waste_quantity_unit != null) return true;
  if (rec.nonHazardousWasteWaterUnit != null || rec.non_hazardous_waste_water_unit != null) return true;
  return false;
}

/**
 * Dedupe key for rows in `process_wm_manufacturing_units` (and safe for MP arrays):
 * - Persisted WM rows: **one key per WM DB id** so two plants with the same name + same
 *   reporting years are never merged (that used to swap / overwrite table values on reload).
 * - Unsaved WM-like rows: fall back to name + years + urn, then MP manufacturing keys.
 */
function manufacturingWasteOrProcessDedupeKey(unit: ManufacturingUnitLike): string {
  const wmId = wmUnitNumericId(unit);
  if (wmId > 0) {
    return `wm:db:${wmId}`;
  }
  if (looksLikeWmManufacturingUnitRow(unit)) {
    const rec = unit as Record<string, unknown>;
    const [y1, y2, y3] = hazardousWasteYearTriple(unit);
    const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
    const name = (pickString(unit.unitName, rec.unit_name) || 'unit').toLowerCase();
    return `wm:nu:${urn}|${name}|${y1}|${y2}|${y3}`;
  }
  return manufacturingProcessDedupeKey(unit);
}

/** Prefer rows with more filled WM quantity cells when picking between duplicate WM DB ids. */
function wmRowCompletenessScore(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  let s = 0;
  const bump = (v: unknown) => {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) s += 1e12;
  };
  bump(rec.hazardousWasteProductionYear3 ?? rec.hazardous_waste_production_year3);
  bump(rec.hazardousWasteQuantityYear3 ?? rec.hazardous_waste_quantity_year3);
  bump(rec.nonHazardousWasteProductionYear3 ?? rec.non_hazardous_waste_production_year3);
  bump(rec.nonHazardousWasteWaterYear3 ?? rec.non_hazardous_waste_water_year3);
  return s;
}

/**
 * One row per plant (latest meaningful submit wins).
 */
export function dedupeManufacturingUnits<T extends ManufacturingUnitLike>(units: T[]): T[] {
  const winners = new Map<string, T>();

  for (const unit of units) {
    const key = manufacturingWasteOrProcessDedupeKey(unit);

    const prev = winners.get(key);
    const scoreU = unitQualityScore(unit) + wmRowCompletenessScore(unit);
    const scoreP = prev ? unitQualityScore(prev) + wmRowCompletenessScore(prev) : -Infinity;
    if (!prev || scoreU > scoreP) {
      winners.set(key, unit);
    }
  }

  const deduped = Array.from(winners.values());
  const substantive = deduped.filter((unit) => hasSubstantiveManufacturingData(unit));
  if (substantive.length === 0) return deduped;
  /**
   * Keep every persisted server row (numeric DB id) so multiple plants stay visible even if
   * some are still blank while others are filled. Only strip unsaved empty shells (no id, no data)
   * when at least one substantive row exists — avoids hiding "Unit 3" placeholders after reload.
   */
  return deduped.filter(
    (unit) =>
      hasSubstantiveManufacturingData(unit) || unitNumericId(unit) > 0 || wmUnitNumericId(unit) > 0
  );
}
