import { isRawMaterialsYearSelected } from './rawMaterialsContentUnitsSubmit';

export type AlternativeRawMaterialUnitState = {
  id: string;
  isOpen: boolean;
  unitName: string;
  year: string;
  yeardata1: string;
  yeardata2: string;
  yeardata3?: number;
};

export function formatAlternativeRawMaterialYearForForm(year: unknown): string {
  return isRawMaterialsYearSelected(year as string | number) ? String(year) : '';
}

function formatQuantityForForm(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric === 0 ? '' : String(numeric);
  return String(value).trim();
}

function normalizeAlternativeRawMaterialUnitRow(
  row: Record<string, unknown>,
  index: number,
): AlternativeRawMaterialUnitState {
  return {
    id: String(
      row._id ??
        row.rawMaterialsUtilizationManufacturingUnitId ??
        `alt-raw-material-unit-api-${index}-${Date.now()}`,
    ),
    isOpen: false,
    unitName: String(row.unitName ?? ''),
    year: formatAlternativeRawMaterialYearForForm(row.year),
    yeardata1: formatQuantityForForm(row.yeardata1),
    yeardata2: formatQuantityForForm(row.yeardata2),
    yeardata3:
      Number.isFinite(Number(row.yeardata3)) && Number(row.yeardata3) !== 0
        ? Number(row.yeardata3)
        : undefined,
  };
}

/** Read utilization manufacturing units from a URN details payload. */
export function extractAlternativeRawMaterialUnitsFromUrn(
  urnData: unknown,
): AlternativeRawMaterialUnitState[] | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const u = urnData as Record<string, unknown>;

  const altUnitsSource =
    u.raw_materials_utilization_manufacturing_units ??
    u.raw_materials_alternative_raw_materials_manufacturing_units;

  if (Array.isArray(altUnitsSource) && altUnitsSource.length > 0) {
    const first = altUnitsSource[0] as Record<string, unknown>;
    if (Array.isArray(first?.units)) {
      const merged = (altUnitsSource as Record<string, unknown>[]).flatMap(
        (item) => (item.units as Record<string, unknown>[]) || [],
      );
      return merged.map((row, index) => normalizeAlternativeRawMaterialUnitRow(row, index));
    }
    return (altUnitsSource as Record<string, unknown>[]).map((row, index) =>
      normalizeAlternativeRawMaterialUnitRow(row, index),
    );
  }

  const altDataRaw = u.raw_materials_utilization ?? u.raw_materials_alternative_raw_materials;
  const altData = Array.isArray(altDataRaw)
    ? (altDataRaw as Record<string, unknown>[])[0]
    : (altDataRaw as Record<string, unknown> | null);
  if (altData && Array.isArray(altData.units)) {
    return (altData.units as Record<string, unknown>[]).map((row, index) =>
      normalizeAlternativeRawMaterialUnitRow(row, index),
    );
  }

  return null;
}

export function extractAlternativeRawMaterialsDetailsFromUrn(urnData: unknown): string {
  if (!urnData || typeof urnData !== 'object') return '';
  const u = urnData as Record<string, unknown>;
  const altDataRaw = u.raw_materials_utilization ?? u.raw_materials_alternative_raw_materials;
  const altData = Array.isArray(altDataRaw)
    ? (altDataRaw as Record<string, unknown>[])[0]
    : (altDataRaw as Record<string, unknown> | null);
  return String(altData?.details ?? '');
}

/** Merge server units after save while keeping accordion open/closed state. */
export function mergeAlternativeUnitsPreservingUi(
  prev: AlternativeRawMaterialUnitState[],
  server: AlternativeRawMaterialUnitState[],
): AlternativeRawMaterialUnitState[] {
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
