/**
 * Legacy GreenPro vendor panel: Manufacturing Process → Energy Consumption year columns.
 * Mirrors data_mp_units_values.php / js_add.php cascade (Year 3 master).
 */

export function getCurrentCalendarYear(): number {
  return new Date().getFullYear();
}

/** New unit: current year, then 5 decrements (6 options). */
export function buildEcdYear3OptionsNewUnit(): string[] {
  const y = getCurrentCalendarYear();
  const options = [String(y)];
  let cur = y;
  for (let i = 0; i < 5; i++) {
    cur -= 1;
    options.push(String(cur));
  }
  return options;
}

/** Edit mode: 5 years; first loop iteration does not decrement (zz === 5). */
export function buildEcdYear3OptionsEditMode(): string[] {
  const y = getCurrentCalendarYear();
  const options: string[] = [];
  let cur = y;
  for (let zz = 5; zz >= 1; zz--) {
    if (zz !== 5) cur -= 1;
    options.push(String(cur));
  }
  return options;
}

/** Five options starting at startYear, subtracting 1 each step. */
export function buildDescendingYearOptions(startYear: number, count = 5): string[] {
  if (!Number.isFinite(startYear)) return [];
  const options: string[] = [];
  let cur = startYear;
  for (let i = 0; i < count; i++) {
    options.push(String(cur));
    cur -= 1;
  }
  return options;
}

export type EcdYearCascadeFromY3 = {
  ecdYear1: string;
  ecdYear2: string;
  ecdYear3: string;
  year1Options: string[];
  year2Options: string[];
  reYear: string;
};

/** On Year 3 change: repopulate Year 1 & 2 lists and set consecutive defaults. */
export function applyEcdYear3Cascade(ecdYear3: string): EcdYearCascadeFromY3 | null {
  const y3 = Number.parseInt(ecdYear3, 10);
  if (!Number.isFinite(y3)) return null;
  const year2Options = buildDescendingYearOptions(y3 - 1, 5);
  const year1Options = buildDescendingYearOptions(y3 - 2, 5);
  return {
    ecdYear3: String(y3),
    ecdYear2: year2Options[0] ?? '',
    ecdYear1: year1Options[0] ?? '',
    year2Options,
    year1Options,
    reYear: String(y3),
  };
}

/**
 * On Year 2 change: Year 1 is always one calendar year before Year 2 (Year 1 < Year 2).
 * If Year 2 is not less than Year 3, it is clamped to Year 3 − 1.
 */
export function applyEcdYear2Cascade(
  ecdYear2: string,
  ecdYear3?: string
): { ecdYear2: string; ecdYear1: string; year1Options: string[] } | null {
  let y2 = Number.parseInt(ecdYear2, 10);
  if (!Number.isFinite(y2)) return null;

  const y3 = ecdYear3 ? Number.parseInt(ecdYear3, 10) : Number.NaN;
  if (Number.isFinite(y3) && y2 >= y3) {
    y2 = y3 - 1;
  }

  const year1Options = buildDescendingYearOptions(y2 - 1, 5);
  const ecdYear1 = String(y2 - 1);
  return { ecdYear2: String(y2), ecdYear1, year1Options };
}

/** Year 1 options must be strictly earlier than Year 2. */
export function getEcdYear1OptionsForYear2(ecdYear2: string): string[] {
  const y2 = Number.parseInt(ecdYear2, 10);
  if (!Number.isFinite(y2)) return [];
  return buildDescendingYearOptions(y2 - 1, 5);
}

/** Keep a saved year visible/selectable even if outside the default generated list. */
export function ensureYearInOptions(options: string[], year: string): string[] {
  const y = year.trim();
  if (!y) return options;
  if (options.includes(y)) return options;
  const merged = [y, ...options];
  return merged.sort((a, b) => Number.parseInt(b, 10) - Number.parseInt(a, 10));
}

export function getEcdYear3SelectOptions(_isPersistedUnit?: boolean, _cascadeActive?: boolean): string[] {
  return buildEcdYear3OptionsNewUnit();
}

export function getEcdYear2SelectOptions(
  unit: { ecdYear3: string; ecdYear2: string },
  year2OptionsFromCascade?: string[]
): string[] {
  if (!unit.ecdYear3) return [];
  if (year2OptionsFromCascade?.length) return year2OptionsFromCascade;
  const y3 = Number.parseInt(unit.ecdYear3, 10);
  if (!Number.isFinite(y3)) return [];
  return buildDescendingYearOptions(y3 - 1, 5);
}

export function getEcdYear1SelectOptions(
  unit: { ecdYear3: string; ecdYear2: string; ecdYear1: string },
  year1OptionsFromCascade?: string[]
): string[] {
  if (!unit.ecdYear3 || !unit.ecdYear2) return [];
  if (year1OptionsFromCascade?.length) return year1OptionsFromCascade;
  return getEcdYear1OptionsForYear2(unit.ecdYear2);
}

/**
 * When loading saved manufacturing units (e.g. after admin resend), build year dropdown
 * options immediately and enforce Year 1 < Year 2 < Year 3.
 */
export function hydrateEcdYearFieldsFromSaved(saved: {
  ecdYear1?: string;
  ecdYear2?: string;
  ecdYear3?: string;
}): EcdYearCascadeFromY3 & { ecdYearCascadeActive: true } | null {
  const y3Str = (saved.ecdYear3 ?? '').trim();
  if (!y3Str) return null;
  const y3 = Number.parseInt(y3Str, 10);
  if (!Number.isFinite(y3)) return null;

  const year2Options = buildDescendingYearOptions(y3 - 1, 5);

  let y2 = Number.parseInt((saved.ecdYear2 ?? '').trim(), 10);
  if (!Number.isFinite(y2) || y2 >= y3) {
    y2 = y3 - 1;
  }

  let y1 = Number.parseInt((saved.ecdYear1 ?? '').trim(), 10);
  if (!Number.isFinite(y1) || y1 >= y2) {
    y1 = y2 - 1;
  }

  const year1Options = buildDescendingYearOptions(y2 - 1, 5);

  return {
    ecdYear3: String(y3),
    ecdYear2: String(y2),
    ecdYear1: String(y1),
    year2Options,
    year1Options,
    reYear: String(y3),
    ecdYearCascadeActive: true,
  };
}

/** Default new manufacturing unit years (Year 3 pre-filled + cascade). */
export function defaultNewUnitEcdYears(): Pick<
  EcdYearCascadeFromY3,
  'ecdYear1' | 'ecdYear2' | 'ecdYear3' | 'reYear'
> {
  const y3 = String(getCurrentCalendarYear());
  const cascade = applyEcdYear3Cascade(y3);
  return {
    ecdYear1: cascade?.ecdYear1 ?? '',
    ecdYear2: cascade?.ecdYear2 ?? '',
    ecdYear3: y3,
    reYear: y3,
  };
}
