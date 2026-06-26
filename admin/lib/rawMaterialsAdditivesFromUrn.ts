/** Normalize raw materials additives (step 14) rows from vendor/API field names. */

export type NormalizedAdditivesUnit = {
  unitName: string;
  year: number | null;
  ppcProduced: number | null;
  ppcFlyAshUsed: number | null;
  ppcFlyAshContentPct: number | null;
  pscProduced: number | null;
  pscSlagUsed: number | null;
  pscSlagContentPct: number | null;
  cocProduced: number | null;
  cocAdditivesUsed: number | null;
  cocAdditivesContentPct: number | null;
};

export type AdditivesAggregatePercentages = {
  ppc: number | null;
  psc: number | null;
  coc: number | null;
};

function parseNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Vendor portal stores PPC in year1/year2/year3; admin legacy used year1a/year1b/year1. */
function usesVendorPpcFieldLayout(row: Record<string, unknown>): boolean {
  return row.year1 != null || row.year2 != null;
}

/** S. No 2 / S. No 1 × 100; matches vendor safeDiv with max(denominator, 1). */
export function additivesContentPercent(
  used: number | null,
  produced: number | null,
  storedPercent: number | null,
): number | null {
  if (used !== null && produced !== null) {
    const denominator = Math.max(produced, 1);
    return Number(((used / denominator) * 100).toFixed(2));
  }
  if (storedPercent !== null) return Number(storedPercent.toFixed(2));
  return null;
}

export function normalizeAdditivesUnitRow(row: Record<string, unknown>): NormalizedAdditivesUnit {
  const vendorPpc = usesVendorPpcFieldLayout(row);

  if (vendorPpc) {
    const ppcProduced = parseNum(row.year1);
    const ppcFlyAshUsed = parseNum(row.year2);
    const pscProduced = parseNum(row.year1a);
    const pscSlagUsed = parseNum(row.year2a);
    const cocProduced = parseNum(row.year1b);
    const cocAdditivesUsed = parseNum(row.year2b ?? row.year2c);

    return {
      unitName: pickString(row.unitName),
      year: parseNum(row.year ?? row.yeara),
      ppcProduced,
      ppcFlyAshUsed,
      ppcFlyAshContentPct: additivesContentPercent(
        ppcFlyAshUsed,
        ppcProduced,
        parseNum(row.year3),
      ),
      pscProduced,
      pscSlagUsed,
      pscSlagContentPct: additivesContentPercent(
        pscSlagUsed,
        pscProduced,
        parseNum(row.year3a),
      ),
      cocProduced,
      cocAdditivesUsed,
      cocAdditivesContentPct: additivesContentPercent(
        cocAdditivesUsed,
        cocProduced,
        parseNum(row.year3b ?? row.year3c),
      ),
    };
  }

  const ppcProduced = parseNum(row.year1a);
  const ppcFlyAshUsed = parseNum(row.year1b);
  const pscProduced = parseNum(row.year2a);
  const pscSlagUsed = parseNum(row.year2b);
  const cocProduced = parseNum(row.year3a);
  const cocAdditivesUsed = parseNum(row.year3b);

  return {
    unitName: pickString(row.unitName),
    year: parseNum(row.year ?? row.yeara),
    ppcProduced,
    ppcFlyAshUsed,
    ppcFlyAshContentPct: additivesContentPercent(
      ppcFlyAshUsed,
      ppcProduced,
      parseNum(row.year1),
    ),
    pscProduced,
    pscSlagUsed,
    pscSlagContentPct: additivesContentPercent(
      pscSlagUsed,
      pscProduced,
      parseNum(row.year2),
    ),
    cocProduced,
    cocAdditivesUsed,
    cocAdditivesContentPct: additivesContentPercent(
      cocAdditivesUsed,
      cocProduced,
      parseNum(row.year3),
    ),
  };
}

export function flattenAdditivesApiRows(raw: unknown[]): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (Array.isArray(rec.units)) {
      for (const unit of rec.units) {
        if (unit && typeof unit === "object") out.push(unit as Record<string, unknown>);
      }
    } else {
      out.push(rec);
    }
  }
  return out;
}

export function normalizeAdditivesRows(raw: unknown[]): NormalizedAdditivesUnit[] {
  return flattenAdditivesApiRows(raw).map((row) => normalizeAdditivesUnitRow(row));
}

const ADDITIVES_DATA_KEYS = [
  "raw_materials_additives",
  "raw_materials_additives_manufacturing_units",
] as const;

function additivesUnitDedupeKey(row: Record<string, unknown>): string {
  if (typeof row._id === "string" && row._id) return row._id;
  if (row.rawMaterialsAdditivesId != null) return String(row.rawMaterialsAdditivesId);
  return `${row.unitName ?? "unit"}-${row.year ?? "year"}`;
}

/** Collect additives unit rows from admin `rawMaterialsData` buckets (incl. nested `units`). */
export function additivesRowsFromRawMaterialsData(
  rawMaterialsData: Record<string, Array<Record<string, unknown>>>
): Record<string, unknown>[] {
  const merged: Record<string, unknown>[] = [];
  for (const key of ADDITIVES_DATA_KEYS) {
    const rows = rawMaterialsData[key];
    if (Array.isArray(rows)) merged.push(...flattenAdditivesApiRows(rows));
  }
  const seen = new Set<string>();
  const deduped: Record<string, unknown>[] = [];
  merged.forEach((row) => {
    const key = additivesUnitDedupeKey(row);
    if (seen.has(key)) return;
    seen.add(key);
    deduped.push(row);
  });
  return deduped;
}

export function formatAdminAdditivesPercent(value: number | null): string {
  return value === null ? "N/A" : `${value.toFixed(2)}%`;
}

/** Step 14 table row labels — matches vendor certification form. */
export const ADMIN_ADDITIVES_ROW_LABELS = {
  ppcContent: "Fly Ash Content(S. No 2 / S.No 1)",
  pscContent: "Slag Content(S. No 2 / S.No 1)",
  cocContent: "Additives Content (S. No 2 / S.No 1)",
} as const;

/** Map API rows to vendor-parity display rows; optional placeholder when empty. */
export function normalizeAdditivesRowsForAdmin(
  rawRows: Record<string, unknown>[],
  options?: { ensureMinimumOne?: boolean }
): NormalizedAdditivesUnit[] {
  const parsed = rawRows.map((row) => normalizeAdditivesUnitRow(row));
  if (parsed.length > 0) return parsed;
  if (!options?.ensureMinimumOne) return [];
  return [
    {
      unitName: "",
      year: null,
      ppcProduced: null,
      ppcFlyAshUsed: null,
      ppcFlyAshContentPct: null,
      pscProduced: null,
      pscSlagUsed: null,
      pscSlagContentPct: null,
      cocProduced: null,
      cocAdditivesUsed: null,
      cocAdditivesContentPct: null,
    },
  ];
}

/** Sum quantities across units, then ratio × 100 (matches vendor aggregate intent). */
export function aggregateAdditivesPercentages(
  units: NormalizedAdditivesUnit[],
): AdditivesAggregatePercentages {
  let ppcProducedSum = 0;
  let ppcFlyAshSum = 0;
  let pscProducedSum = 0;
  let pscSlagSum = 0;
  let cocProducedSum = 0;
  let cocAdditivesSum = 0;

  for (const row of units) {
    ppcProducedSum += row.ppcProduced ?? 0;
    ppcFlyAshSum += row.ppcFlyAshUsed ?? 0;
    pscProducedSum += row.pscProduced ?? 0;
    pscSlagSum += row.pscSlagUsed ?? 0;
    cocProducedSum += row.cocProduced ?? 0;
    cocAdditivesSum += row.cocAdditivesUsed ?? 0;
  }

  return {
    ppc:
      ppcProducedSum > 0
        ? Number(((ppcFlyAshSum / ppcProducedSum) * 100).toFixed(2))
        : null,
    psc:
      pscProducedSum > 0
        ? Number(((pscSlagSum / pscProducedSum) * 100).toFixed(2))
        : null,
    coc:
      cocProducedSum > 0
        ? Number(((cocAdditivesSum / cocProducedSum) * 100).toFixed(2))
        : null,
  };
}
