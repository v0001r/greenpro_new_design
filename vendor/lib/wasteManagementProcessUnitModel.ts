import {
  applyEcdYear2Cascade,
  applyEcdYear3Cascade,
  getEcdYear1OptionsForYear2,
  hydrateEcdYearFieldsFromSaved,
} from '@/lib/manufacturingEnergyYears';
import {
  MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
  type MpOptionalNumber,
  mpFormatReductionFromProductions,
  mpNumericCellDisplay,
  parseOptionalMpNonNegative,
  reductionWithFallback,
  roundTo,
  serializeMpOptionalNumericForApi,
} from '@/lib/manufacturingProcessUnitModel';
import { getWasteManagementUnitDbId } from '@/lib/processManufacturingAggregate';
import type { ProcessWmManufacturingUnitDto } from '@/services/processWmManufacturingUnits.service';

export type { MpOptionalNumber };

export type WasteManagementUnitRow = {
  id: string;
  isOpen: boolean;
  unitName: string;
  hazardousWasteYear1: string;
  hazardousWasteYear2: string;
  hazardousWasteYear3: string;
  hazardousYearCascadeActive: boolean;
  hazardousWasteYear1Options: string[];
  hazardousWasteYear2Options: string[];
  isPersistedWasteUnit?: boolean;
  hazardousWasteProductionUnit: string;
  hazardousWasteQuantityUnit: string;
  hazardousWasteProductionYear1: MpOptionalNumber;
  hazardousWasteProductionYear2: MpOptionalNumber;
  hazardousWasteProductionYear3: MpOptionalNumber;
  hazardousWasteQuantityYear1: MpOptionalNumber;
  hazardousWasteQuantityYear2: MpOptionalNumber;
  hazardousWasteQuantityYear3: MpOptionalNumber;
  nonHazardousWasteProductionUnit: string;
  nonHazardousWasteWaterUnit: string;
  nonHazardousWasteProductionYear1: MpOptionalNumber;
  nonHazardousWasteProductionYear2: MpOptionalNumber;
  nonHazardousWasteProductionYear3: MpOptionalNumber;
  nonHazardousWasteWaterYear1: MpOptionalNumber;
  nonHazardousWasteWaterYear2: MpOptionalNumber;
  nonHazardousWasteWaterYear3: MpOptionalNumber;
  wmImplementationDetailsWmUnits: string;
  processWmManufacturingUnitId?: number;
};

export function normalizeWmProductionMeasureUnit(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s || s === 'Units') return MP_DEFAULT_PRODUCTION_MEASURE_UNIT;
  return s;
}

export function hydrateWmOptionalNumber(value: unknown): MpOptionalNumber {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

function wmNumericFromRow(row: Record<string, unknown>, camelKey: string): MpOptionalNumber {
  const direct = row[camelKey];
  if (direct !== undefined && direct !== null && !(typeof direct === 'string' && direct.trim() === '')) {
    return hydrateWmOptionalNumber(direct);
  }
  const snakeKey = camelKey
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/Year(\d)$/i, 'year$1')
    .toLowerCase();
  return hydrateWmOptionalNumber(row[snakeKey]);
}

const toFiniteNumber = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const safeDiv = (a: number, b: number) => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return 0;
  return a / b;
};

export function formatWmCalc(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(2);
}

export function calcSpecificHazardousWaste(u: WasteManagementUnitRow, year: 1 | 2 | 3): number {
  const prodRaw =
    year === 1
      ? u.hazardousWasteProductionYear1
      : year === 2
        ? u.hazardousWasteProductionYear2
        : u.hazardousWasteProductionYear3;
  const qtyRaw =
    year === 1
      ? u.hazardousWasteQuantityYear1
      : year === 2
        ? u.hazardousWasteQuantityYear2
        : u.hazardousWasteQuantityYear3;
  return safeDiv(toFiniteNumber(qtyRaw), toFiniteNumber(prodRaw));
}

export function calcSpecificNonHazardousWaste(u: WasteManagementUnitRow, year: 1 | 2 | 3): number {
  const prodRaw =
    year === 1
      ? u.nonHazardousWasteProductionYear1
      : year === 2
        ? u.nonHazardousWasteProductionYear2
        : u.nonHazardousWasteProductionYear3;
  const qtyRaw =
    year === 1
      ? u.nonHazardousWasteWaterYear1
      : year === 2
        ? u.nonHazardousWasteWaterYear2
        : u.nonHazardousWasteWaterYear3;
  return safeDiv(toFiniteNumber(qtyRaw), toFiniteNumber(prodRaw));
}

export function getWasteUnitLabel(qtyUnit: string, prodUnit: string): string {
  return `${qtyUnit} / ${prodUnit}`;
}

export function makeWasteManagementUnit(): WasteManagementUnitRow {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    isOpen: false,
    unitName: '',
    hazardousWasteYear1: '',
    hazardousWasteYear2: '',
    hazardousWasteYear3: '',
    hazardousYearCascadeActive: true,
    hazardousWasteYear1Options: [],
    hazardousWasteYear2Options: [],
    isPersistedWasteUnit: false,
    hazardousWasteProductionUnit: normalizeWmProductionMeasureUnit(null),
    hazardousWasteQuantityUnit: 'Kgs',
    hazardousWasteProductionYear1: undefined,
    hazardousWasteProductionYear2: undefined,
    hazardousWasteProductionYear3: undefined,
    hazardousWasteQuantityYear1: undefined,
    hazardousWasteQuantityYear2: undefined,
    hazardousWasteQuantityYear3: undefined,
    nonHazardousWasteProductionUnit: normalizeWmProductionMeasureUnit(null),
    nonHazardousWasteWaterUnit: 'Kgs',
    nonHazardousWasteProductionYear1: undefined,
    nonHazardousWasteProductionYear2: undefined,
    nonHazardousWasteProductionYear3: undefined,
    nonHazardousWasteWaterYear1: undefined,
    nonHazardousWasteWaterYear2: undefined,
    nonHazardousWasteWaterYear3: undefined,
    wmImplementationDetailsWmUnits: '',
  };
}

export function mapWmApiRowsToUnitRows(rawWmUnits: unknown[]): WasteManagementUnitRow[] {
  if (rawWmUnits.length === 0) return [makeWasteManagementUnit()];
  return rawWmUnits.map((raw) => {
    const u = raw as Record<string, unknown>;
    const y1 = String(u.hazardousWasteYear1 ?? u.hazardous_waste_year1 ?? '').trim();
    const y2 = String(u.hazardousWasteYear2 ?? u.hazardous_waste_year2 ?? '').trim();
    const y3 = String(u.hazardousWasteYear3 ?? u.hazardous_waste_year3 ?? '').trim();
    const hHydr = hydrateEcdYearFieldsFromSaved({
      ecdYear1: y1,
      ecdYear2: y2,
      ecdYear3: y3 === '---' ? '' : y3,
    });
    const wmDbId = getWasteManagementUnitDbId(raw);
    return {
      id: wmDbId != null ? `wm-unit-db-${wmDbId}` : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      isOpen: false,
      unitName: String(u.unitName ?? u.unit_name ?? ''),
      hazardousWasteYear1: hHydr?.ecdYear1 ?? y1,
      hazardousWasteYear2: hHydr?.ecdYear2 ?? y2,
      hazardousWasteYear3: hHydr?.ecdYear3 ?? (y3 === '---' ? '' : y3),
      hazardousYearCascadeActive: true,
      hazardousWasteYear1Options: hHydr?.year1Options ?? [],
      hazardousWasteYear2Options: hHydr?.year2Options ?? [],
      isPersistedWasteUnit: true,
      hazardousWasteProductionUnit: normalizeWmProductionMeasureUnit(
        u.hazardousWasteProductionUnit ?? u.hazardous_waste_production_unit
      ),
      hazardousWasteQuantityUnit: String(u.hazardousWasteQuantityUnit ?? u.hazardous_waste_quantity_unit ?? 'Kgs'),
      hazardousWasteProductionYear1: wmNumericFromRow(u, 'hazardousWasteProductionYear1'),
      hazardousWasteProductionYear2: wmNumericFromRow(u, 'hazardousWasteProductionYear2'),
      hazardousWasteProductionYear3: wmNumericFromRow(u, 'hazardousWasteProductionYear3'),
      hazardousWasteQuantityYear1: wmNumericFromRow(u, 'hazardousWasteQuantityYear1'),
      hazardousWasteQuantityYear2: wmNumericFromRow(u, 'hazardousWasteQuantityYear2'),
      hazardousWasteQuantityYear3: wmNumericFromRow(u, 'hazardousWasteQuantityYear3'),
      nonHazardousWasteProductionUnit: normalizeWmProductionMeasureUnit(
        u.nonHazardousWasteProductionUnit ?? u.non_hazardous_waste_production_unit
      ),
      nonHazardousWasteWaterUnit: String(u.nonHazardousWasteWaterUnit ?? u.non_hazardous_waste_water_unit ?? 'Kgs'),
      nonHazardousWasteProductionYear1: wmNumericFromRow(u, 'nonHazardousWasteProductionYear1'),
      nonHazardousWasteProductionYear2: wmNumericFromRow(u, 'nonHazardousWasteProductionYear2'),
      nonHazardousWasteProductionYear3: wmNumericFromRow(u, 'nonHazardousWasteProductionYear3'),
      nonHazardousWasteWaterYear1: wmNumericFromRow(u, 'nonHazardousWasteWaterYear1'),
      nonHazardousWasteWaterYear2: wmNumericFromRow(u, 'nonHazardousWasteWaterYear2'),
      nonHazardousWasteWaterYear3: wmNumericFromRow(u, 'nonHazardousWasteWaterYear3'),
      wmImplementationDetailsWmUnits: String(
        u.wmImplementationDetailsWmUnits ?? u.wm_implementation_details_wm_units ?? ''
      ),
      ...(wmDbId != null ? { processWmManufacturingUnitId: wmDbId } : {}),
    };
  });
}

export function applyHazardousWasteYear3ChangeToUnit(
  current: WasteManagementUnitRow,
  value: string
): WasteManagementUnitRow {
  if (!value.trim()) {
    return {
      ...current,
      hazardousWasteYear3: '',
      hazardousWasteYear2: '',
      hazardousWasteYear1: '',
      hazardousYearCascadeActive: true,
      hazardousWasteYear1Options: [],
      hazardousWasteYear2Options: [],
    };
  }
  const cascade = applyEcdYear3Cascade(value);
  if (!cascade) return current;
  return {
    ...current,
    hazardousWasteYear3: cascade.ecdYear3,
    hazardousWasteYear2: cascade.ecdYear2,
    hazardousWasteYear1: cascade.ecdYear1,
    hazardousYearCascadeActive: true,
    isPersistedWasteUnit: false,
    hazardousWasteYear1Options: cascade.year1Options,
    hazardousWasteYear2Options: cascade.year2Options,
  };
}

export function applyHazardousWasteYear2ChangeToUnit(
  current: WasteManagementUnitRow,
  value: string
): WasteManagementUnitRow {
  if (!current.hazardousWasteYear3) return current;
  if (!value.trim()) {
    return {
      ...current,
      hazardousWasteYear2: '',
      hazardousWasteYear1: '',
      hazardousYearCascadeActive: true,
    };
  }
  const cascade = applyEcdYear2Cascade(value, current.hazardousWasteYear3);
  if (!cascade) return current;
  return {
    ...current,
    hazardousWasteYear2: cascade.ecdYear2,
    hazardousWasteYear1: cascade.ecdYear1,
    hazardousYearCascadeActive: true,
    isPersistedWasteUnit: false,
    hazardousWasteYear1Options: cascade.year1Options,
  };
}

export function applyHazardousWasteYear1ChangeToUnit(
  current: WasteManagementUnitRow,
  value: string
): WasteManagementUnitRow {
  if (!current.hazardousWasteYear3 || !current.hazardousWasteYear2) return current;
  const y2 = Number.parseInt(current.hazardousWasteYear2, 10);
  let y1 = Number.parseInt(value, 10);
  let hazardousWasteYear1 = value;
  if (Number.isFinite(y2) && Number.isFinite(y1) && y1 >= y2) {
    y1 = y2 - 1;
    hazardousWasteYear1 = String(y1);
  }
  return {
    ...current,
    hazardousWasteYear1,
    hazardousYearCascadeActive: true,
    isPersistedWasteUnit: false,
    hazardousWasteYear1Options: Number.isFinite(y2)
      ? getEcdYear1OptionsForYear2(current.hazardousWasteYear2)
      : current.hazardousWasteYear1Options,
  };
}

export function collectWmUnitDeleteIds(
  rawServerRows: unknown[],
  currentUnits: WasteManagementUnitRow[]
): number[] {
  const prevIds = new Set<number>();
  for (const row of rawServerRows) {
    const id = getWasteManagementUnitDbId(row);
    if (id != null) prevIds.add(id);
  }
  const keepIds = new Set<number>();
  for (const u of currentUnits) {
    const id = u.processWmManufacturingUnitId;
    if (id != null && id > 0) keepIds.add(id);
  }
  return [...prevIds].filter((id) => !keepIds.has(id));
}

export function joinWmImplementationFromUnits(units: WasteManagementUnitRow[]): string {
  return units
    .map((unit) => unit.wmImplementationDetailsWmUnits.trim())
    .filter(Boolean)
    .join('\n\n');
}

export function buildWmUnitSubmitPayload(u: WasteManagementUnitRow, urnNo: string): ProcessWmManufacturingUnitDto {
  const hazSpec1 = calcSpecificHazardousWaste(u, 1);
  const hazSpec2 = calcSpecificHazardousWaste(u, 2);
  const hazSpec3 = calcSpecificHazardousWaste(u, 3);
  const nonHazSpec1 = calcSpecificNonHazardousWaste(u, 1);
  const nonHazSpec2 = calcSpecificNonHazardousWaste(u, 2);
  const nonHazSpec3 = calcSpecificNonHazardousWaste(u, 3);
  const bulkRshwd = reductionWithFallback(hazSpec1, hazSpec2, hazSpec3);
  const bulkRsnhwd = reductionWithFallback(nonHazSpec1, nonHazSpec2, nonHazSpec3);

  return {
    urnNo,
    unitName: u.unitName,
    ...(Number.isFinite(Number(u.processWmManufacturingUnitId)) && Number(u.processWmManufacturingUnitId) > 0
      ? { processWmManufacturingUnitId: Number(u.processWmManufacturingUnitId) }
      : {}),
    hazardousWasteYear1: u.hazardousWasteYear1,
    hazardousWasteYear2: u.hazardousWasteYear2,
    hazardousWasteYear3: u.hazardousWasteYear3,
    hazardousWasteProductionUnit: u.hazardousWasteProductionUnit,
    hazardousWasteQuantityUnit: u.hazardousWasteQuantityUnit,
    hazardousWasteProductionYear1: serializeMpOptionalNumericForApi(u.hazardousWasteProductionYear1),
    hazardousWasteProductionYear2: serializeMpOptionalNumericForApi(u.hazardousWasteProductionYear2),
    hazardousWasteProductionYear3: serializeMpOptionalNumericForApi(u.hazardousWasteProductionYear3),
    hazardousWasteQuantityYear1: serializeMpOptionalNumericForApi(u.hazardousWasteQuantityYear1),
    hazardousWasteQuantityYear2: serializeMpOptionalNumericForApi(u.hazardousWasteQuantityYear2),
    hazardousWasteQuantityYear3: serializeMpOptionalNumericForApi(u.hazardousWasteQuantityYear3),
    nonHazardousWasteYear1: u.hazardousWasteYear1,
    nonHazardousWasteYear2: u.hazardousWasteYear2,
    nonHazardousWasteYear3: u.hazardousWasteYear3,
    nonHazardousWasteProductionUnit: u.nonHazardousWasteProductionUnit,
    nonHazardousWasteWaterUnit: u.nonHazardousWasteWaterUnit,
    nonHazardousWasteProductionYear1: serializeMpOptionalNumericForApi(u.nonHazardousWasteProductionYear1),
    nonHazardousWasteProductionYear2: serializeMpOptionalNumericForApi(u.nonHazardousWasteProductionYear2),
    nonHazardousWasteProductionYear3: serializeMpOptionalNumericForApi(u.nonHazardousWasteProductionYear3),
    nonHazardousWasteWaterYear1: serializeMpOptionalNumericForApi(u.nonHazardousWasteWaterYear1),
    nonHazardousWasteWaterYear2: serializeMpOptionalNumericForApi(u.nonHazardousWasteWaterYear2),
    nonHazardousWasteWaterYear3: serializeMpOptionalNumericForApi(u.nonHazardousWasteWaterYear3),
    calculateBulkRshwd: roundTo(bulkRshwd, 4),
    calculateBulkRsnhwd: roundTo(bulkRsnhwd, 4),
    calculateBulkRshwdMultipled: String(
      roundTo(bulkRshwd * toFiniteNumber(u.hazardousWasteProductionYear3), 4)
    ),
    calculateBulkRsnhwdMultipled: String(
      roundTo(bulkRsnhwd * toFiniteNumber(u.nonHazardousWasteProductionYear3), 4)
    ),
    wmImplementationDetailsWmUnits: u.wmImplementationDetailsWmUnits || '',
  };
}

export {
  mpNumericCellDisplay,
  parseOptionalMpNonNegative,
  mpFormatReductionFromProductions,
  reductionWithFallback,
};
