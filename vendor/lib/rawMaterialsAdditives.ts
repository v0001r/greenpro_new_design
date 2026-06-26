import type { RawMaterialsAdditivesUnitDto } from '@/services/rawMaterials.service';
import { isRawMaterialsYearSelected } from './rawMaterialsContentUnitsSubmit';

export type AdditivesUnitState = {
  id: string;
  isOpen: boolean;
  unitName: string;
  year: string;
  ppcProduced: string;
  ppcFlyAshUsed: string;
  ppcFlyAshContent?: number;
  pscProduced: string;
  pscSlagUsed: string;
  pscSlagContent?: number;
  cocProduced: string;
  cocAdditivesUsed: string;
  cocAdditivesContent?: number;
  ppcDescription: string;
  pscDescription: string;
  cocDescription: string;
};

export type AdditivesUnitInput = Omit<AdditivesUnitState, 'id' | 'isOpen'> & { id?: string };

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

/** Display blank when absent; preserve explicit zero from API. */
export function formatAdditivesQuantityForForm(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const n = Number(value);
  if (Number.isFinite(n)) return String(n);
  return String(value).trim();
}

export function formatAdditivesYearForForm(year: unknown): string {
  return isRawMaterialsYearSelected(year as string | number) ? String(year) : '';
}

export function normalizeAdditivesUnitFromApi(
  row: Record<string, unknown>,
  index: number,
): AdditivesUnitState {
  return {
    id: String(
      row._id ?? row.rawMaterialsAdditivesId ?? `additives-unit-api-${index}-${Date.now()}`,
    ),
    isOpen: false,
    unitName: String(row.unitName ?? ''),
    year: formatAdditivesYearForForm(row.year ?? row.yeara),
    ppcProduced: formatAdditivesQuantityForForm(row.year1),
    ppcFlyAshUsed: formatAdditivesQuantityForForm(row.year2),
    ppcFlyAshContent: Number.isFinite(Number(row.year3)) ? Number(row.year3) : undefined,
    pscProduced: formatAdditivesQuantityForForm(row.year1a),
    pscSlagUsed: formatAdditivesQuantityForForm(row.year2a),
    pscSlagContent: Number.isFinite(Number(row.year3a)) ? Number(row.year3a) : undefined,
    cocProduced: formatAdditivesQuantityForForm(row.year1b),
    cocAdditivesUsed: formatAdditivesQuantityForForm(row.year2b ?? row.year2c),
    cocAdditivesContent: Number.isFinite(Number(row.year3b))
      ? Number(row.year3b)
      : Number.isFinite(Number(row.year3c))
        ? Number(row.year3c)
        : undefined,
    ppcDescription: String(row.ppc ?? ''),
    pscDescription: String(row.psc ?? ''),
    cocDescription: String(row.coc ?? ''),
  };
}

export function extractAdditivesUnitsFromUrn(urnData: unknown): AdditivesUnitState[] | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const raw = (urnData as Record<string, unknown>).raw_materials_additives;
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const first = raw[0] as Record<string, unknown>;
  if (Array.isArray(first?.units)) {
    const merged = (raw as Record<string, unknown>[]).flatMap(
      (item) => (item.units as Record<string, unknown>[]) || [],
    );
    return merged.map((row, index) => normalizeAdditivesUnitFromApi(row, index));
  }

  return (raw as Record<string, unknown>[]).map((row, index) =>
    normalizeAdditivesUnitFromApi(row, index),
  );
}

export function mergeAdditivesUnitsPreservingUi(
  prev: AdditivesUnitState[],
  server: AdditivesUnitState[],
): AdditivesUnitState[] {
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

function unitHasMeaningfulInput(unit: AdditivesUnitInput): boolean {
  const fields = [
    unit.unitName,
    unit.ppcProduced,
    unit.ppcFlyAshUsed,
    unit.pscProduced,
    unit.pscSlagUsed,
    unit.cocProduced,
    unit.cocAdditivesUsed,
  ];
  return fields.some((value) => String(value ?? '').trim() !== '');
}

/** Build replace-all additives units payload for POST. */
export function buildAdditivesUnitsPayload(units: AdditivesUnitInput[]): RawMaterialsAdditivesUnitDto[] {
  return units
    .map((unit, index) => {
      if (!unitHasMeaningfulInput(unit)) return null;

      const unitName = String(unit.unitName || '').trim();
      const yearNum = isRawMaterialsYearSelected(unit.year) ? Number(unit.year) : 0;
      const ppcProduced = toNumberOrNull(unit.ppcProduced);
      const ppcFlyAshUsed = toNumberOrNull(unit.ppcFlyAshUsed);
      const pscProduced = toNumberOrNull(unit.pscProduced);
      const pscSlagUsed = toNumberOrNull(unit.pscSlagUsed);
      const cocProduced = toNumberOrNull(unit.cocProduced);
      const cocAdditivesUsed = toNumberOrNull(unit.cocAdditivesUsed);
      const ppcContent =
        ppcProduced != null && ppcProduced > 0 && ppcFlyAshUsed != null
          ? Number((safeDiv(ppcFlyAshUsed, ppcProduced) * 100).toFixed(2))
          : null;
      const pscContent =
        pscProduced != null && pscProduced > 0 && pscSlagUsed != null
          ? Number((safeDiv(pscSlagUsed, pscProduced) * 100).toFixed(2))
          : null;
      const cocContent =
        cocProduced != null && cocProduced > 0 && cocAdditivesUsed != null
          ? Number((safeDiv(cocAdditivesUsed, cocProduced) * 100).toFixed(2))
          : null;

      return {
        unitName: unitName || `Manufacturing Unit ${index + 1}`,
        year: yearNum,
        yeara: yearNum,
        year1: ppcProduced,
        year2: ppcFlyAshUsed,
        year3: ppcContent,
        year1a: pscProduced,
        year2a: pscSlagUsed,
        year3a: pscContent,
        year1b: cocProduced,
        year2b: cocAdditivesUsed,
        year3b: cocContent,
        year2c: cocAdditivesUsed,
        year3c: cocContent,
        ppc: String(unit.ppcDescription || '').trim(),
        psc: String(unit.pscDescription || '').trim(),
        coc: String(unit.cocDescription || '').trim(),
        percentcoc: cocContent == null ? undefined : `${cocContent}%`,
      };
    })
    .filter((row): row is RawMaterialsAdditivesUnitDto => row !== null);
}

export function formatAdditivesPercentDisplay(
  numerator: string,
  denominator: string,
  computed: string,
): string {
  if (!String(numerator ?? '').trim() && !String(denominator ?? '').trim()) return '';
  return Number.isFinite(Number(computed)) ? computed : '0.00';
}

/** Step 14 table copy — matches certification form screenshots. */
export const ADDITIVES_FORM_COPY = {
  ppc: {
    title: 'Portland Pozzolana Cement (PPC)',
    intro:
      'Provide the details of fly ash used and total quantity of Portland Pozzolana Cement produced in the last one year.',
    row1: 'Quantity of Portland Pozzolana Cement Produced',
    row2: 'Quantity of Fly Ash Used in Portland Pozzolana Cement Production',
    row3: 'Fly Ash Content(S. No 2 / S.No 1)',
  },
  psc: {
    title: 'Portland Slag Cement (PSC)',
    intro:
      'Provide the details of slag used and total quantity of Portland Slag Cement produced in the last one year.',
    row1: 'Total Quantity of Portland Slag Cement Produced',
    row2: 'Total Quantity of Slag Used in Portland Slag Cement production',
    row3: 'Slag Content(S. No 2 / S.No 1)',
  },
  coc: {
    title: 'Composite Cement (CoC)',
    intro:
      'Provide the details of slag and fly ash used and total quantity of Composite Cement produced in the last one year.',
    row1: 'Total Quantity of Composite Cement Produced',
    row2: 'Total Quantity of Slag and Fly Ash Used in Composite Cement Production',
    row3: 'Additives Content (S. No 2 / S.No 1)',
  },
} as const;

export function defaultAdditivesReportingYear(): string {
  return String(new Date().getFullYear());
}

/** First manufacturing unit expanded so PPC / PSC / CoC tables are visible on load. */
export function openFirstAdditivesUnit<T extends { isOpen: boolean }>(units: T[]): T[] {
  return units.map((unit, index) => (index === 0 ? { ...unit, isOpen: true } : unit));
}
