/**
 * Manufacturing process read model for admin URN details.
 * URN-level units/docs are repeated on each product_details_list row — dedupe and keep latest.
 */

export type UrnDocumentRecordLike = {
  _id?: string;
  productDocumentId?: string | number | null;
  documentForm?: string;
  documentFormSubsection?: string;
  formPrimaryId?: string | number | null;
  documentLink?: string;
  documentName?: string;
  documentOriginalName?: string;
  urnNo?: string;
  createdDate?: string;
  updatedDate?: string;
};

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

export type ProcessManufacturingRecordLike = {
  processManufacturingId?: string | number;
  process_manufacturing_id?: string | number;
  updatedDate?: string;
  createdDate?: string;
};

const MANUFACTURING_DOC_SUBSECTIONS = new Set([
  "energy_conservation_supporting_documents",
  "energy_consumption_documents",
]);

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

function mpUnitNumericId(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  const n = Number(
    unit.processMpManufacturingUnitId ??
      unit.process_mp_manufacturing_unit_id ??
      rec.processMpManufacturingUnitId ??
      rec.process_mp_manufacturing_unit_id ??
      rec.processRenewMpManufacturingUnitId ??
      rec.process_renew_mp_manufacturing_unit_id
  );
  return Number.isFinite(n) ? n : 0;
}

function wmUnitNumericId(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  const n = Number(
    unit.processWmManufacturingUnitId ??
      unit.process_wm_manufacturing_unit_id ??
      rec.processWmManufacturingUnitId ??
      rec.process_wm_manufacturing_unit_id ??
      rec.processRenewWmManufacturingUnitId ??
      rec.process_renew_wm_manufacturing_unit_id ??
      unit.processWasteManufacturingUnitId ??
      unit.process_waste_manufacturing_unit_id ??
      rec.processWasteManufacturingUnitId ??
      rec.process_waste_manufacturing_unit_id
  );
  return Number.isFinite(n) ? n : 0;
}

function unitFreshness(unit: ManufacturingUnitLike): number {
  const rec = unit as Record<string, unknown>;
  const idPart = Math.max(mpUnitNumericId(unit), wmUnitNumericId(unit)) * 1_000_000_000_000;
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
    Number(rec.ecdElectricYear3 ?? rec.ecd_electric_year3 ?? 0);
  return Boolean(name) || prod > 0;
}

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

/** Logical plant identity — vendor resubmit may create a new processMpManufacturingUnitId for the same unit name. */
export function manufacturingUnitLogicalKey(unit: ManufacturingUnitLike): string {
  const rec = unit as Record<string, unknown>;
  const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
  const name = pickString(unit.unitName, rec.unit_name).toLowerCase();
  return `${urn}|${name || "__unnamed__"}`;
}

function manufacturingProcessDedupeKey(unit: ManufacturingUnitLike): string {
  const rec = unit as Record<string, unknown>;
  const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
  const name = pickString(unit.unitName, rec.unit_name).toLowerCase();
  if (name) {
    return `name:${urn}|${name}`;
  }
  const idNum = mpUnitNumericId(unit);
  if (idNum > 0) {
    return `unnamed:${urn}|id:${idNum}`;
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

function looksLikeWmManufacturingUnitRow(unit: ManufacturingUnitLike): boolean {
  if (wmUnitNumericId(unit) > 0) return true;
  const rec = unit as Record<string, unknown>;
  const [y1, y2, y3] = hazardousWasteYearTriple(unit);
  if (y1 || y2 || y3) {
    // MP rows may include WM year fields; prefer MP when ECD / MP id is present.
    if (mpUnitNumericId(unit) > 0) return false;
    if (pickString(unit.ecdYear1, rec.ecd_year1) || pickString(unit.ecdYear3, rec.ecd_year3)) {
      return false;
    }
    return true;
  }
  if (rec.hazardousWasteProductionUnit != null || rec.hazardous_waste_production_unit != null) return true;
  if (rec.nonHazardousWasteProductionUnit != null || rec.non_hazardous_waste_production_unit != null) {
    return true;
  }
  return false;
}

function manufacturingWasteOrProcessDedupeKey(unit: ManufacturingUnitLike): string {
  const wmId = wmUnitNumericId(unit);
  if (wmId > 0) {
    return `wm:db:${wmId}`;
  }
  if (looksLikeWmManufacturingUnitRow(unit)) {
    const rec = unit as Record<string, unknown>;
    const [y1, y2, y3] = hazardousWasteYearTriple(unit);
    const urn = pickString(unit.urnNo, rec.urn_no).toLowerCase();
    const name = (pickString(unit.unitName, rec.unit_name) || "unit").toLowerCase();
    return `wm:nu:${urn}|${name}|${y1}|${y2}|${y3}`;
  }
  return manufacturingProcessDedupeKey(unit);
}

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

/** Stable key for a process unit — aligned with vendor dedupe (name-based for MP). */
export function manufacturingUnitDedupeKey(unit: ManufacturingUnitLike): string {
  return manufacturingWasteOrProcessDedupeKey(unit);
}

/**
 * One row per manufacturing plant (latest submit wins).
 * Matches vendor portal — merges duplicate unit names even when WM year fields differ.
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
  return deduped.filter(
    (unit) =>
      hasSubstantiveManufacturingData(unit) || mpUnitNumericId(unit) > 0 || wmUnitNumericId(unit) > 0
  );
}

export function urnDocumentDedupeKey(doc: UrnDocumentRecordLike): string {
  return [
    pickString(doc._id),
    pickString(doc.productDocumentId),
    pickString(doc.documentForm).toLowerCase(),
    pickString(doc.documentFormSubsection).toLowerCase(),
    pickString(doc.formPrimaryId),
    pickString(doc.documentLink),
    pickString(doc.documentName),
    pickString(doc.documentOriginalName),
  ].join("|");
}

/** Generic document dedupe (non-manufacturing). */
export function dedupeUrnDocumentRecords<T extends UrnDocumentRecordLike>(docs: T[]): T[] {
  return Array.from(new Map(docs.map((doc) => [urnDocumentDedupeKey(doc), doc])).values());
}

/**
 * Manufacturing supporting documents: keep every distinct file (including multiple per subsection).
 * Still removes exact duplicate rows repeated across `product_details_list` copies (same id/link/name key).
 */
export function dedupeManufacturingDocuments<T extends UrnDocumentRecordLike>(docs: T[]): T[] {
  const filtered = docs.filter(isManufacturingProcessDocument);
  return dedupeUrnDocumentRecords(filtered);
}

/** Matches vendor `isRenewableYes` — show renewable energy tables only when utilization is yes. */
export function isRenewableEnergyUtilizationYes(value: unknown): boolean {
  const v = String(value ?? "")
    .toLowerCase()
    .trim();
  return v === "yes" || v === "1" || v === "true";
}

export function formatRenewableEnergyUtilizationLabel(value: unknown): string {
  if (value == null || value === "") return "—";
  return isRenewableEnergyUtilizationYes(value) ? "Yes" : "No";
}

export function isManufacturingProcessDocument(doc: UrnDocumentRecordLike): boolean {
  const form = pickString(doc.documentForm).toLowerCase();
  const sub = pickString(doc.documentFormSubsection).toLowerCase();
  if (form && form !== "process_manufacturing") return false;
  return MANUFACTURING_DOC_SUBSECTIONS.has(sub);
}

function processManufacturingFreshness(record: ProcessManufacturingRecordLike): number {
  const rec = record as Record<string, unknown>;
  const id = Number(
    record.processManufacturingId ?? record.process_manufacturing_id ?? rec.processManufacturingId ?? 0
  );
  const idPart = Number.isFinite(id) ? id * 1_000_000_000_000 : 0;
  const updated = parseMs(record.updatedDate ?? rec.updated_date);
  const created = parseMs(record.createdDate ?? rec.created_date);
  return idPart + (updated || created);
}

/** Latest process_manufacturing header row (not the first product_details_list copy). */
export function pickLatestProcessManufacturing<T extends ProcessManufacturingRecordLike>(
  records: T[]
): T | null {
  if (records.length === 0) return null;
  return records.reduce((best, row) =>
    processManufacturingFreshness(row) > processManufacturingFreshness(best) ? row : best
  );
}
