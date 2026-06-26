import type { RawMaterialsUtilizationManufacturingUnitDto } from '@/services/rawMaterials.service';
import { extractAlternativeRawMaterialUnitsFromUrn } from './rawMaterialsAlternativeUnits';
import {
  contentUnitRowHasAnyField,
  hasNumericEntry,
  isRawMaterialsYearSelected,
} from './rawMaterialsContentUnitsSubmit';

export type AlternativeUtilizationUnitRow = {
  id?: string;
  unitName: string;
  year: string;
  yeardata1: string;
  yeardata2: string;
};

function hasText(value: unknown): boolean {
  return String(value ?? '').trim().length > 0;
}

function utilizationRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const record = urnData as Record<string, unknown>;
  const raw = record.raw_materials_utilization ?? record.raw_materials_alternative_raw_materials;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function alternativeUnitRowHasAnyField(unit: AlternativeUtilizationUnitRow): boolean {
  return contentUnitRowHasAnyField({
    unitName: unit.unitName,
    year: unit.year,
    unit1: 0,
    yeardata1: unit.yeardata1,
    unit2: 0,
    yeardata2: unit.yeardata2,
  });
}

export function alternativeRawMaterialUnitsForCompare(units: AlternativeUtilizationUnitRow[]): string {
  return JSON.stringify(
    units
      .map((unit) => ({
        unitName: String(unit.unitName ?? '').trim(),
        year: isRawMaterialsYearSelected(unit.year) ? String(unit.year) : '',
        yeardata1: hasNumericEntry(unit.yeardata1) ? String(Number(unit.yeardata1)) : '',
        yeardata2: hasNumericEntry(unit.yeardata2) ? String(Number(unit.yeardata2)) : '',
      }))
      .filter((row) => row.unitName || row.yeardata1 || row.yeardata2),
  );
}

/** True when Save & Next would send new details, units, files, or an intentional clear of saved data. */
export function hasAlternativeRawMaterialsActionableSubmit(input: {
  details: string;
  units: AlternativeUtilizationUnitRow[];
  uploadCount: number;
  urnData?: unknown;
}): boolean {
  if (hasText(input.details)) return true;
  if (input.units.some(alternativeUnitRowHasAnyField)) return true;
  if (input.uploadCount > 0) return true;

  const urnData = input.urnData;
  if (!urnData) return false;

  const api = utilizationRecordFromUrn(urnData);
  const apiDetails = api ? String(api.details ?? '').trim() : '';
  if (hasText(apiDetails) && !hasText(input.details)) return true;

  const serverUnits = extractAlternativeRawMaterialUnitsFromUrn(urnData) ?? [];
  const serverHasUnits = serverUnits.some(alternativeUnitRowHasAnyField);
  const formHasUnits = input.units.some(alternativeUnitRowHasAnyField);
  if (serverHasUnits && !formHasUnits) return true;

  return false;
}

export function alternativeRawMaterialsFormMatchesPersisted(
  urnData: unknown,
  details: string,
  units: AlternativeUtilizationUnitRow[],
): boolean {
  const api = utilizationRecordFromUrn(urnData);
  const apiDetails = api ? String(api.details ?? '').trim() : '';
  if (details.trim() !== apiDetails) return false;

  const serverUnits = extractAlternativeRawMaterialUnitsFromUrn(urnData) ?? [];
  return alternativeRawMaterialUnitsForCompare(units) === alternativeRawMaterialUnitsForCompare(serverUnits);
}

function toNumberOrNull(value: string | number | undefined): number | null {
  const s = String(value ?? '').trim();
  if (!s) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function safeDiv(numerator: number, denominator: number): number {
  if (!denominator) return 0;
  return numerator / denominator;
}

/** Rows with unit name or consumption data (partial save allowed). */
export function buildAlternativeUtilizationUnitsPayload(
  units: AlternativeUtilizationUnitRow[],
  _yearOptions: string[]
): RawMaterialsUtilizationManufacturingUnitDto[] {
  return units
    .map((unit, index) => {
      const unitName = String(unit.unitName || '').trim();
      const yeardata1Raw = String(unit.yeardata1 ?? '').trim();
      const yeardata2Raw = String(unit.yeardata2 ?? '').trim();
      if (!unitName && !yeardata1Raw && !yeardata2Raw) return null;

      const yearStr = isRawMaterialsYearSelected(unit.year) ? String(unit.year) : '0';
      const yeardata1 = toNumberOrNull(yeardata1Raw);
      const yeardata2 = toNumberOrNull(yeardata2Raw);
      const yeardata3 =
        yeardata1 != null && yeardata1 > 0 && yeardata2 != null
          ? Number((safeDiv(yeardata2, yeardata1) * 100).toFixed(2))
          : 0;

      return {
        unitName: unitName || `Manufacturing Unit ${index + 1}`,
        year: Number(yearStr),
        yeardata1,
        yeardata2,
        yeardata3,
      };
    })
    .filter((row): row is RawMaterialsUtilizationManufacturingUnitDto => row !== null);
}

/** Pass through vendor textarea only — units are saved via the manufacturing-units API. */
export function buildUtilizationDetailsForSubmit(detailsText: string): string {
  return String(detailsText || '').trim();
}
