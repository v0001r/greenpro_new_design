import {
  formatEcdNumericDisplay,
  parseEcdNumericInput,
  sanitizeEcdNumericInput,
} from '@/lib/ecdNumericInput';
import { hasNumericEntry } from '@/lib/rawMaterialsContentUnitsSubmit';

/** Year / label fields stored as plain strings, not optional numerics. */
export const UTILIZATION_RMC_YEAR_FIELD_KEYS = new Set([
  'consumptionYear1',
  'consumptionYear2',
  'consumptionYear3',
  'productionYear1',
  'productionYear2',
  'productionYear3',
  'plantYear1',
  'plantYear2',
  'plantYear3',
  'plantYear4',
  'totalYear',
]);

/** Free-text fields (not quantities). */
export const UTILIZATION_RMC_TEXT_FIELD_KEYS = new Set(['plant1']);

/** Totals derived in the UI / payload; not edited directly. */
export const UTILIZATION_RMC_COMPUTED_FIELD_KEYS = new Set([
  'total1',
  'total2',
  'total3',
  'brandTotalConcrete',
  'productionYear1TotalConcrete',
  'productionYear2TotalConcrete',
  'productionYear3TotalConcrete',
  'opcSubstitution',
]);

export function isUtilizationRmcYearOrTextField(key: string): boolean {
  return UTILIZATION_RMC_YEAR_FIELD_KEYS.has(key) || UTILIZATION_RMC_TEXT_FIELD_KEYS.has(key);
}

export function isUtilizationRmcComputedField(key: string): boolean {
  return UTILIZATION_RMC_COMPUTED_FIELD_KEYS.has(key);
}

export function getUtilizationRmcNumericFieldKeys(allKeys: Iterable<string> = []): string[] {
  return [...allKeys].filter(
    (key) => !isUtilizationRmcYearOrTextField(key) && !isUtilizationRmcComputedField(key),
  );
}

/** Format on blur: empty stays empty; explicit zero stays zero. */
export function normalizeUtilizationRmcFieldValue(value: string): string {
  const nextRaw = sanitizeEcdNumericInput(String(value ?? ''));
  if (nextRaw === '' || nextRaw === '.') return '';
  return formatEcdNumericDisplay(parseEcdNumericInput(nextRaw));
}

/**
 * Hydrate one optional numeric cell from API.
 * Distinguishes explicit zero from legacy rows where every untouched field was saved as 0.
 */
export function hydrateUtilizationRmcNumericFromApi(
  apiValue: unknown,
  apiRecord: Record<string, unknown>,
  numericFieldKeys: string[],
): string {
  if (apiValue === null || apiValue === undefined || apiValue === '') return '';

  const numeric = Number(apiValue);
  if (!Number.isFinite(numeric)) return String(apiValue).trim();
  if (numeric !== 0) return String(numeric);

  const anyNonZero = numericFieldKeys.some((key) => {
    const value = apiRecord[key];
    if (value === null || value === undefined || value === '') return false;
    const n = Number(value);
    return Number.isFinite(n) && n !== 0;
  });
  if (anyNonZero) return '0';

  const zeroKeys = numericFieldKeys.filter((key) => {
    const value = apiRecord[key];
    return value !== null && value !== undefined && value !== '' && Number(value) === 0;
  });
  const hasUnsetNumeric = numericFieldKeys.some((key) => {
    const value = apiRecord[key];
    return value === null || value === undefined || value === '';
  });

  if (hasUnsetNumeric && zeroKeys.length > 0) return '0';

  // Legacy rows: every numeric field stored as 0 with no nulls — show as blank.
  return '';
}

export function hydrateUtilizationRmcStringFieldFromApi(apiValue: unknown, fallback: string): string {
  if (apiValue === null || apiValue === undefined) return fallback;
  return String(apiValue);
}

export function hydrateUtilizationRmcValuesFromApi<T extends Record<string, string>>(
  apiRecord: Record<string, unknown>,
  defaults: T,
): T {
  const normalizedApi = normalizeUtilizationRmcApiRecord(apiRecord);
  const numericFieldKeys = getUtilizationRmcNumericFieldKeys(Object.keys(defaults));
  const next = { ...defaults };

  Object.keys(defaults).forEach((key) => {
    const apiValue = normalizedApi[key];
    if (isUtilizationRmcYearOrTextField(key)) {
      next[key as keyof T] = hydrateUtilizationRmcStringFieldFromApi(
        apiValue,
        defaults[key as keyof T],
      ) as T[keyof T];
      return;
    }
    if (isUtilizationRmcComputedField(key)) {
      return;
    }
    next[key as keyof T] = hydrateUtilizationRmcNumericFromApi(
      apiValue,
      normalizedApi,
      numericFieldKeys,
    ) as T[keyof T];
  });

  return next;
}

/** Blank → null on save; explicit zero (including user-entered 0) → 0. */
export function serializeUtilizationRmcNumericForApi(value: string): number | null {
  if (!hasNumericEntry(value)) return null;
  const n = Number(String(value).trim());
  if (!Number.isFinite(n)) return null;
  return Math.max(0, n);
}

/** Blank text / year labels → null on save. */
export function serializeUtilizationRmcStringForApi(value: string): string | null {
  const trimmed = String(value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

const RAW_CONSUMPTION_ROW_KEYS = [
  'cement',
  'flyash',
  'coarseAggregate',
  'fineAggregate',
  'admixture',
  'alcofine',
  'ggbs',
  'anyOtherMaterial',
] as const;

const BRAND_CONCRETE_KEYS = [
  'brandConcreteWithHighScm',
  'brandHighStrengthConcrete',
  'brandSelfCpmactingConcrete',
  'brandLowDensityConcrete',
  'brandClsmConcrete',
  'brandAnyOtherTypes',
] as const;

const PRODUCTION_YEAR_SUFFIXES = [
  'ConcreteWithHighScm',
  'HighStrengthConcrete',
  'SelfCpmactingConcrete',
  'LowDensityConcrete',
  'ClsmConcrete',
  'AnyOtherTypes',
] as const;

/** Backend schema / API keys → form state keys (legacy frontend typo). */
const UTILIZATION_RMC_API_FIELD_ALIASES: Record<string, string> = {
  brandSelfCpmactiongConcrete: 'brandSelfCpmactingConcrete',
  brandSelfCpmactionConcrete: 'brandSelfCpmactingConcrete',
  brandSelfCompactingConcrete: 'brandSelfCpmactingConcrete',
  productionYear1SelfCpmactiongConcrete: 'productionYear1SelfCpmactingConcrete',
  productionYear2SelfCpmactiongConcrete: 'productionYear2SelfCpmactingConcrete',
  productionYear3SelfCpmactiongConcrete: 'productionYear3SelfCpmactingConcrete',
  productionYear1SelfCompactingConcrete: 'productionYear1SelfCpmactingConcrete',
  productionYear2SelfCompactingConcrete: 'productionYear2SelfCpmactingConcrete',
  productionYear3SelfCompactingConcrete: 'productionYear3SelfCpmactingConcrete',
};

function normalizeUtilizationRmcApiRecord(
  apiRecord: Record<string, unknown>,
): Record<string, unknown> {
  const normalized = { ...apiRecord };
  for (const [aliasKey, canonicalKey] of Object.entries(UTILIZATION_RMC_API_FIELD_ALIASES)) {
    if (normalized[canonicalKey] === undefined && normalized[aliasKey] !== undefined) {
      normalized[canonicalKey] = normalized[aliasKey];
    }
  }
  return normalized;
}

function serializeUtilizationRmcAggregatedTotalForApi(
  total: number,
  sourceValues: string[],
): number | null {
  if (!sourceValues.some(hasNumericEntry)) return null;
  return Number(total.toFixed(2));
}

export type UtilizationRmcComputedTotals = {
  rawTotals: { total1: number; total2: number; total3: number };
  productionTotals: {
    totalBrandNameConcrete: number;
    totalProductionYear1Final: number;
    totalProductionYear2Final: number;
    totalProductionYear3Final: number;
  };
  substitution: { ratio: number };
};

export function buildUtilizationRmcSubmitPayload(
  urnNo: string,
  values: Record<string, string>,
  computed: UtilizationRmcComputedTotals,
): { urnNo: string } & Record<string, string | number | null> {
  const consumptionByYear = (year: 1 | 2 | 3) =>
    RAW_CONSUMPTION_ROW_KEYS.map((key) => values[`${key}${year}`] ?? '');
  const productionByYear = (year: 1 | 2 | 3) =>
    PRODUCTION_YEAR_SUFFIXES.map((suffix) => values[`productionYear${year}${suffix}`] ?? '');

  const payload: { urnNo: string } & Record<string, string | number | null> = { urnNo };

  Object.entries(values).forEach(([key, value]) => {
    if (isUtilizationRmcComputedField(key)) return;
    payload[key] = isUtilizationRmcYearOrTextField(key)
      ? serializeUtilizationRmcStringForApi(value)
      : serializeUtilizationRmcNumericForApi(value);
  });

  payload.total1 = serializeUtilizationRmcAggregatedTotalForApi(
    computed.rawTotals.total1,
    consumptionByYear(1),
  );
  payload.total2 = serializeUtilizationRmcAggregatedTotalForApi(
    computed.rawTotals.total2,
    consumptionByYear(2),
  );
  payload.total3 = serializeUtilizationRmcAggregatedTotalForApi(
    computed.rawTotals.total3,
    consumptionByYear(3),
  );
  payload.brandTotalConcrete = serializeUtilizationRmcAggregatedTotalForApi(
    computed.productionTotals.totalBrandNameConcrete,
    BRAND_CONCRETE_KEYS.map((key) => values[key] ?? ''),
  );
  payload.productionYear1TotalConcrete = serializeUtilizationRmcAggregatedTotalForApi(
    computed.productionTotals.totalProductionYear1Final,
    productionByYear(1),
  );
  payload.productionYear2TotalConcrete = serializeUtilizationRmcAggregatedTotalForApi(
    computed.productionTotals.totalProductionYear2Final,
    productionByYear(2),
  );
  payload.productionYear3TotalConcrete = serializeUtilizationRmcAggregatedTotalForApi(
    computed.productionTotals.totalProductionYear3Final,
    productionByYear(3),
  );
  payload.totalYear = serializeUtilizationRmcNumericForApi(values.totalYear ?? '');
  payload.opcSubstitution =
    hasNumericEntry(values.totalQuantityOfOpcUsed) || hasNumericEntry(values.totalQuantityOfSupplementary)
      ? Number(computed.substitution.ratio.toFixed(4))
      : null;

  return payload;
}

export function rmcNumericForTotal(value: string): number {
  return hasNumericEntry(value) ? Number(String(value).trim()) : 0;
}
