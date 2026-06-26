/** Manufacturing-unit steps (recycled, regional, rapidly renewable, recovery) — form-only replace payload. */

export const RAW_MATERIALS_YEAR_SELECT_LABEL = 'Select year';

export function isRawMaterialsYearSelected(year: string | number | undefined): boolean {
  const y = String(year ?? '').trim();
  if (!y || y === '---') return false;
  const n = Number(y);
  return Number.isFinite(n) && n >= 1900 && n <= 2100;
}

/** True when the user entered a number, including explicit zero (not blank / default empty). */
export function hasNumericEntry(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  const s = String(value).trim();
  if (s === '') return false;
  return Number.isFinite(Number(s));
}

/** Parse API quantity for content-unit hydration; preserves explicit zero. */
export function parseRawMaterialsQuantityFromApi(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return undefined;
  return numeric;
}

/** Format saved quantity for form inputs; blank when absent (or legacy stored zero). */
export function hydrateRawMaterialsQuantityForForm(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric === 0 ? '' : String(numeric);
  return String(value).trim();
}

type ContentUnitYeardataApiRow = {
  yeardata1?: unknown;
  yeardata2?: unknown;
};

/**
 * Hydrate one yeardata field from an API unit row.
 * Distinguishes explicit zero from legacy unset values that were coerced to 0 on save.
 */
export function hydrateContentUnitYeardataFromApi(
  row: ContentUnitYeardataApiRow,
  field: 'yeardata1' | 'yeardata2',
): string {
  const value = row[field];
  if (value === null || value === undefined || value === '') return '';

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return String(value).trim();
  if (numeric !== 0) return String(numeric);

  const otherField = field === 'yeardata1' ? 'yeardata2' : 'yeardata1';
  const otherValue = row[otherField];
  if (otherValue === null || otherValue === undefined || otherValue === '') return '0';

  const otherNumeric = Number(otherValue);
  if (!Number.isFinite(otherNumeric) || otherNumeric !== 0) return '0';

  // Both yeardata are 0 — legacy rows where empty fields were saved as 0; show as blank.
  return '';
}

/** Hydrate both yeardata fields from an API content-unit row. */
export function hydrateContentUnitYeardataFieldsFromApi(row: ContentUnitYeardataApiRow): {
  yeardata1: string;
  yeardata2: string;
} {
  return {
    yeardata1: hydrateContentUnitYeardataFromApi(row, 'yeardata1'),
    yeardata2: hydrateContentUnitYeardataFromApi(row, 'yeardata2'),
  };
}

/** Serialize yeardata for submit; empty inputs become null, not 0. */
function toSubmitYeardata(value: unknown): number | null {
  if (!hasNumericEntry(value)) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function hasText(value: unknown): boolean {
  return String(value ?? '').trim().length > 0;
}

export type RawMaterialsContentUnitInput = {
  unitName: string;
  year: string | number;
  unit1: number;
  yeardata1: number | string;
  unit2: number;
  yeardata2: number | string;
};

export type RawMaterialsContentUnitPayload = {
  unitName: string;
  year: number;
  unit1: number;
  yeardata1: number | null;
  unit2: number;
  yeardata2: number | null;
};

/** Matches `anyContentUnitRowFilled` — unit1/unit2 are measurement types, not “filled” data. */
export function contentUnitRowHasAnyField(row: RawMaterialsContentUnitInput): boolean {
  return (
    hasText(row.unitName) ||
    isRawMaterialsYearSelected(row.year) ||
    hasNumericEntry(row.yeardata1) ||
    hasNumericEntry(row.yeardata2)
  );
}

/**
 * Build units array from the form only (full replace).
 * Do not merge prior GET rows — cleared fields must not re-send old API values.
 */
export function buildRawMaterialsContentUnitsPayloadForSubmit(
  rows: RawMaterialsContentUnitInput[]
): RawMaterialsContentUnitPayload[] {
  const result: RawMaterialsContentUnitPayload[] = [];
  const seen = new Set<string>();

  rows.forEach((row, index) => {
    const normalized: RawMaterialsContentUnitPayload = {
      unitName: String(row.unitName ?? '').trim(),
      year: isRawMaterialsYearSelected(row.year) ? Number(row.year) : 0,
      unit1: Number(row.unit1) || 0,
      yeardata1: toSubmitYeardata(row.yeardata1),
      unit2: Number(row.unit2) || 0,
      yeardata2: toSubmitYeardata(row.yeardata2),
    };

    if (!contentUnitRowHasAnyField(row)) return;

    const dedupeKey = normalized.unitName
      ? `${normalized.unitName}|${normalized.year}|${normalized.unit1}|${normalized.yeardata1}|${normalized.unit2}|${normalized.yeardata2}`
      : `__row_${index}|${normalized.year}|${normalized.unit1}|${normalized.yeardata1}|${normalized.unit2}|${normalized.yeardata2}`;

    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    result.push(normalized);
  });

  return result;
}
