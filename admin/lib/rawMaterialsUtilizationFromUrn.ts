/** Read utilization / alternative raw materials rows from admin `rawMaterialsData` bundles. */

export type AlternativeUtilizationUnitDisplayRow = {
  unitName: string;
  year: number | null;
  row1: number | null;
  row2: number | null;
  unitPercent: number | null;
  measurementUnit1: string;
  measurementUnit2: string;
  productionLatestYear: number | null;
};

const RAW_MATERIALS_CAMEL_TO_SNAKE: Record<string, string> = {
  rawMaterialsUtilizationManufacturingUnits: "raw_materials_utilization_manufacturing_units",
  rawMaterialsAlternativeRawMaterialsManufacturingUnits:
    "raw_materials_alternative_raw_materials_manufacturing_units",
  rawMaterialsUtilization: "raw_materials_utilization",
  rawMaterialsAlternativeRawMaterials: "raw_materials_alternative_raw_materials",
  rawMaterialsAdditives: "raw_materials_additives",
  rawMaterialsAdditivesManufacturingUnits: "raw_materials_additives_manufacturing_units",
};

/** Normalize GET / details payload keys into `rawMaterialsData` buckets. */
export function appendRawMaterialsPayloadValue(
  target: Record<string, Array<Record<string, unknown>>>,
  key: string,
  value: unknown
): void {
  const normalizedKey = key.startsWith("raw_materials_")
    ? key
    : RAW_MATERIALS_CAMEL_TO_SNAKE[key];
  if (!normalizedKey || normalizedKey.endsWith("_documents")) return;

  if (Array.isArray(value)) {
    if (!target[normalizedKey]) target[normalizedKey] = [];
    target[normalizedKey].push(...(value as Array<Record<string, unknown>>));
    return;
  }
  if (value && typeof value === "object") {
    if (!target[normalizedKey]) target[normalizedKey] = [];
    target[normalizedKey].push(value as Record<string, unknown>);
  }
}

function parseOptionalNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function rowDedupeKey(row: Record<string, unknown>, index: number): string {
  return (
    (typeof row._id === "string" && row._id) ||
    String(
      row.rawMaterialsUtilizationManufacturingUnitId ??
        row.rawMaterialsUtilizationManufacturingUnitsId ??
        `${row.unitName ?? "unit"}-${row.year ?? "year"}-${index}`
    )
  );
}

function pushUniqueRows(
  target: Array<Record<string, unknown>>,
  seen: Set<string>,
  rows: Array<Record<string, unknown>>
): void {
  rows.forEach((row, index) => {
    const key = rowDedupeKey(row, index);
    if (seen.has(key)) return;
    seen.add(key);
    target.push(row);
  });
}

/** Manufacturing units for step 12 — merges legacy and alternate API keys. */
export function utilizationManufacturingUnitsFromRawMaterialsData(
  data: Record<string, Array<Record<string, unknown>>>
): Array<Record<string, unknown>> {
  const merged: Array<Record<string, unknown>> = [];
  const seen = new Set<string>();

  for (const key of [
    "raw_materials_utilization_manufacturing_units",
    "raw_materials_alternative_raw_materials_manufacturing_units",
  ]) {
    const rows = data[key];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    const first = rows[0] as Record<string, unknown>;
    if (Array.isArray(first?.units)) {
      for (const item of rows) {
        const units = (item as Record<string, unknown>).units;
        if (Array.isArray(units)) {
          pushUniqueRows(merged, seen, units as Array<Record<string, unknown>>);
        }
      }
      continue;
    }

    pushUniqueRows(merged, seen, rows);
  }

  for (const key of ["raw_materials_utilization", "raw_materials_alternative_raw_materials"]) {
    const records = data[key];
    if (!Array.isArray(records)) continue;
    for (const record of records) {
      const units = (record as Record<string, unknown>).units;
      if (Array.isArray(units)) {
        pushUniqueRows(merged, seen, units as Array<Record<string, unknown>>);
      }
    }
  }

  return merged;
}

export function utilizationDetailRecordsFromRawMaterialsData(
  data: Record<string, Array<Record<string, unknown>>>
): Array<Record<string, unknown>> {
  const merged: Array<Record<string, unknown>> = [];
  for (const key of ["raw_materials_utilization", "raw_materials_alternative_raw_materials"]) {
    const rows = data[key];
    if (Array.isArray(rows) && rows.length > 0) merged.push(...rows);
  }
  return merged;
}

/** Vendor step 12 shows quantity rows in Tons when no explicit UOM is stored. */
export function alternativeRawMaterialQuantityMeasurementUnit(
  row: Record<string, unknown>,
  defaultLabel = "Tons"
): string {
  for (const key of [
    "unitOfMeasurement1",
    "unitOfMeasurement2",
    "uom1",
    "uom2",
    "unit_of_measurement_1",
    "unit_of_measurement_2",
    "unitOfMeasurement",
    "uom",
  ]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  const unit1 = row.unit1;
  if (unit1 === 1 || unit1 === "1") return defaultLabel;
  if (typeof unit1 === "string" && unit1.trim() && !/^\d+$/.test(unit1.trim())) return unit1.trim();
  return defaultLabel;
}

/** Map API manufacturing-unit rows to the vendor step-12 measurements table shape. */
export function normalizeAlternativeUtilizationUnitRowsForAdmin(
  rawRows: Array<Record<string, unknown>>,
  options?: { ensureMinimumOne?: boolean }
): AlternativeUtilizationUnitDisplayRow[] {
  const parsed = rawRows
    .map((row, idx) => {
      const row1 = parseOptionalNumber(
        row.totalQuantityRawMaterialsUsed ?? row.row1 ?? row.yeardata1
      );
      const row2 = parseOptionalNumber(
        row.totalQuantityAlternativeRawMaterialsUsed ?? row.row2 ?? row.yeardata2
      );
      const computedPercent =
        row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
      const unitPercent =
        computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
      const unitName =
        (typeof row.unitName === "string" && row.unitName.trim()) ||
        (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
        "";
      const year = parseOptionalNumber(row.year);
      const measurementUnit = alternativeRawMaterialQuantityMeasurementUnit(row);
      const productionLatestYear = parseOptionalNumber(
        row.production_latest_year ??
          row.latest_year_production ??
          row.latestYearProduction ??
          row.productionLatestYear ??
          row.latestYear
      );
      const effectiveProductionLatestYear = productionLatestYear ?? row1;
      return {
        unitName: unitName || `Manufacturing Unit ${idx + 1}`,
        year,
        row1,
        row2,
        unitPercent,
        measurementUnit1: measurementUnit,
        measurementUnit2: measurementUnit,
        productionLatestYear: effectiveProductionLatestYear,
      };
    })
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

  if (parsed.length > 0) return parsed;
  if (!options?.ensureMinimumOne) return [];

  return [
    {
      unitName: "",
      year: null,
      row1: null,
      row2: null,
      unitPercent: null,
      measurementUnit1: "Tons",
      measurementUnit2: "Tons",
      productionLatestYear: null,
    },
  ];
}
