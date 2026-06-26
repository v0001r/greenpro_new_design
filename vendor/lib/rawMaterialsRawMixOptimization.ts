import type { RawMaterialsUtilizationManufacturingUnitDto } from '@/services/rawMaterials.service';
import { hasNumericEntry, isRawMaterialsYearSelected } from './rawMaterialsContentUnitsSubmit';

export type RawMixOptimizationUnitState = {
  id: string;
  isOpen: boolean;
  unitName: string;
  year: string;
  yeardata1: string;
  yeardata2: string;
  yeardata3?: number;
};

export type RawMixOptimizationUnitInput = {
  id?: string;
  unitName: string;
  year: string;
  yeardata1: string;
  yeardata2: string;
};

function safeDiv(numerator: number, denominator: number): number {
  if (!denominator) return 0;
  return numerator / denominator;
}

/** Keep explicit zero values visible after save/revisit. */
export function hydrateRawMixQuantityForForm(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '';
  return String(numeric);
}

export function formatRawMixOptimizationYearForForm(year: unknown): string {
  return isRawMaterialsYearSelected(year as string | number) ? String(year) : '';
}

/** Computed reduction % — blank until both limestone quantities are entered. */
export function getRawMixReductionPercentForForm(unit: {
  yeardata1: string;
  yeardata2: string;
  yeardata3?: number;
}): string {
  const hasYeardata1 = hasNumericEntry(unit.yeardata1);
  const hasYeardata2 = hasNumericEntry(unit.yeardata2);
  if (!hasYeardata1 || !hasYeardata2) return '';
  const total = Number(unit.yeardata1);
  if (total <= 0) return '';
  return ((Number(unit.yeardata2) / total) * 100).toFixed(2);
}

function toSubmitYeardata(value: string): number | null {
  if (!hasNumericEntry(value)) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeRawMixOptimizationUnitRow(
  row: Record<string, unknown>,
  index: number,
): RawMixOptimizationUnitState {
  const yeardata3Num = Number(row.yeardata3);
  return {
    id: String(
      row._id ??
        row.rawMaterialsOptimizationOfRawMixId ??
        row.rawMaterialsRawMixOptimizationId ??
        `raw-mix-optimization-unit-api-${index}-${Date.now()}`,
    ),
    isOpen: false,
    unitName: String(row.unitName ?? ''),
    year: formatRawMixOptimizationYearForForm(row.year),
    yeardata1: hydrateRawMixQuantityForForm(row.yeardata1),
    yeardata2: hydrateRawMixQuantityForForm(row.yeardata2),
    yeardata3: Number.isFinite(yeardata3Num) && yeardata3Num !== 0 ? yeardata3Num : undefined,
  };
}

/** Read raw mix optimization units from a URN details payload. */
export function extractRawMixOptimizationUnitsFromUrn(
  urnData: unknown,
): RawMixOptimizationUnitState[] | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const u = urnData as Record<string, unknown>;

  for (const key of ['raw_materials_optimization_of_raw_mix', 'raw_materials_raw_mix_optimization']) {
    const value = u[key];
    if (!Array.isArray(value) || value.length === 0) continue;

    const first = value[0] as Record<string, unknown>;
    if (Array.isArray(first?.units)) {
      const merged = (value as Record<string, unknown>[]).flatMap(
        (item) => (item.units as Record<string, unknown>[]) || [],
      );
      return merged.map((row, index) => normalizeRawMixOptimizationUnitRow(row, index));
    }

    return (value as Record<string, unknown>[]).map((row, index) =>
      normalizeRawMixOptimizationUnitRow(row, index),
    );
  }

  return null;
}

/** Merge server units after save while keeping accordion open/closed state. */
export function mergeRawMixOptimizationUnitsPreservingUi(
  prev: RawMixOptimizationUnitState[],
  server: RawMixOptimizationUnitState[],
): RawMixOptimizationUnitState[] {
  return server.map((serverUnit, index) => {
    const byId = prev.find((p) => p.id === serverUnit.id);
    const byName = prev.find((p) => p.unitName && p.unitName === serverUnit.unitName);
    const byIndex = prev[index];
    const match = byId ?? byName ?? byIndex;
    return {
      ...serverUnit,
      isOpen: match?.isOpen ?? false,
    };
  });
}

/** Rows with unit name or limestone consumption data (partial save allowed). */
export function buildRawMixOptimizationUnitsPayload(
  units: RawMixOptimizationUnitInput[],
): RawMaterialsUtilizationManufacturingUnitDto[] {
  return units
    .map((unit, index) => {
      const unitName = String(unit.unitName || '').trim();
      const yeardata1Raw = String(unit.yeardata1 ?? '').trim();
      const yeardata2Raw = String(unit.yeardata2 ?? '').trim();
      if (!unitName && !yeardata1Raw && !yeardata2Raw) return null;

      const yearNum = isRawMaterialsYearSelected(unit.year) ? Number(unit.year) : 0;
      const yeardata1 = toSubmitYeardata(yeardata1Raw);
      const yeardata2 = toSubmitYeardata(yeardata2Raw);
      const yeardata3 =
        yeardata1 != null && yeardata1 > 0 && yeardata2 != null
          ? Number((safeDiv(yeardata2, yeardata1) * 100).toFixed(2))
          : 0;

      return {
        unitName: unitName || `Manufacturing Unit ${index + 1}`,
        year: yearNum,
        yeardata1,
        yeardata2,
        yeardata3,
      };
    })
    .filter((row): row is RawMaterialsUtilizationManufacturingUnitDto => row !== null);
}
