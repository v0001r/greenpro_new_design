import { describe, expect, it } from 'vitest';
import {
  buildUtilizationRmcSubmitPayload,
  hydrateUtilizationRmcNumericFromApi,
  hydrateUtilizationRmcValuesFromApi,
  normalizeUtilizationRmcFieldValue,
  serializeUtilizationRmcNumericForApi,
  serializeUtilizationRmcStringForApi,
} from './rawMaterialsUtilizationRmc';

const numericKeys = ['cement1', 'flyash1', 'cement2'];

describe('normalizeUtilizationRmcFieldValue', () => {
  it('keeps empty fields empty on blur', () => {
    expect(normalizeUtilizationRmcFieldValue('')).toBe('');
    expect(normalizeUtilizationRmcFieldValue('.')).toBe('');
  });

  it('formats explicit zero', () => {
    expect(normalizeUtilizationRmcFieldValue('0')).toBe('0');
  });

  it('formats non-zero values', () => {
    expect(normalizeUtilizationRmcFieldValue('12.5')).toBe('12.50');
  });
});

describe('serializeUtilizationRmcNumericForApi', () => {
  it('sends null for blank fields', () => {
    expect(serializeUtilizationRmcNumericForApi('')).toBeNull();
    expect(serializeUtilizationRmcNumericForApi('   ')).toBeNull();
  });

  it('sends zero for explicit zero', () => {
    expect(serializeUtilizationRmcNumericForApi('0')).toBe(0);
  });

  it('sends numbers for entered values', () => {
    expect(serializeUtilizationRmcNumericForApi('4.5')).toBe(4.5);
  });
});

describe('serializeUtilizationRmcStringForApi', () => {
  it('sends null for blank strings', () => {
    expect(serializeUtilizationRmcStringForApi('')).toBeNull();
    expect(serializeUtilizationRmcStringForApi('   ')).toBeNull();
  });

  it('keeps non-empty strings', () => {
    expect(serializeUtilizationRmcStringForApi('Plant A')).toBe('Plant A');
    expect(serializeUtilizationRmcStringForApi('2024')).toBe('2024');
  });
});

describe('buildUtilizationRmcSubmitPayload', () => {
  it('sends null for untouched fields and computed totals with no inputs', () => {
    const payload = buildUtilizationRmcSubmitPayload(
      'URN-1',
      {
        cement1: '',
        flyash1: '',
        consumptionYear1: '',
        plant1: '',
        totalYear: '',
        totalQuantityOfOpcUsed: '',
        totalQuantityOfSupplementary: '',
      },
      {
        rawTotals: { total1: 0, total2: 0, total3: 0 },
        productionTotals: {
          totalBrandNameConcrete: 0,
          totalProductionYear1Final: 0,
          totalProductionYear2Final: 0,
          totalProductionYear3Final: 0,
        },
        substitution: { ratio: 0 },
      },
    );

    expect(payload.urnNo).toBe('URN-1');
    expect(payload.cement1).toBeNull();
    expect(payload.flyash1).toBeNull();
    expect(payload.consumptionYear1).toBeNull();
    expect(payload.plant1).toBeNull();
    expect(payload.total1).toBeNull();
    expect(payload.totalYear).toBeNull();
    expect(payload.opcSubstitution).toBeNull();
  });

  it('sends zero totals when explicit zero values were entered', () => {
    const payload = buildUtilizationRmcSubmitPayload(
      'URN-1',
      { cement1: '0' },
      {
        rawTotals: { total1: 0, total2: 0, total3: 0 },
        productionTotals: {
          totalBrandNameConcrete: 0,
          totalProductionYear1Final: 0,
          totalProductionYear2Final: 0,
          totalProductionYear3Final: 0,
        },
        substitution: { ratio: 0 },
      },
    );

    expect(payload.cement1).toBe(0);
    expect(payload.total1).toBe(0);
  });
});

describe('hydrateUtilizationRmcNumericFromApi', () => {
  it('shows zero only for explicitly saved zero when other fields are unset', () => {
    const api = { cement1: 0, flyash1: null, cement2: null };
    expect(hydrateUtilizationRmcNumericFromApi(api.cement1, api, numericKeys)).toBe('0');
    expect(hydrateUtilizationRmcNumericFromApi(api.flyash1, api, numericKeys)).toBe('');
  });

  it('shows zero alongside non-zero values in the same record', () => {
    const api = { cement1: 0, flyash1: 12, cement2: null };
    expect(hydrateUtilizationRmcNumericFromApi(api.cement1, api, numericKeys)).toBe('0');
  });

  it('treats legacy all-zero rows as blank', () => {
    const api = { cement1: 0, flyash1: 0, cement2: 0 };
    expect(hydrateUtilizationRmcNumericFromApi(api.cement1, api, numericKeys)).toBe('');
    expect(hydrateUtilizationRmcNumericFromApi(api.flyash1, api, numericKeys)).toBe('');
  });
});

describe('hydrateUtilizationRmcValuesFromApi', () => {
  const defaults = {
    consumptionYear1: '',
    productionYear1: '2024',
    cement1: '',
    flyash1: '',
    total1: '',
  };

  it('hydrates mixed null and zero from API', () => {
    const hydrated = hydrateUtilizationRmcValuesFromApi(
      { cement1: 0, flyash1: null, productionYear1: '2023' },
      defaults,
    );
    expect(hydrated.cement1).toBe('0');
    expect(hydrated.flyash1).toBe('');
    expect(hydrated.productionYear1).toBe('2023');
  });

  it('hydrates Self Compacting Concrete from backend canonical API keys', () => {
    const defaultsWithSelfCompacting = {
      ...defaults,
      brandSelfCpmactingConcrete: '',
      productionYear1SelfCpmactingConcrete: '',
      productionYear2SelfCpmactingConcrete: '',
      productionYear3SelfCpmactingConcrete: '',
    };
    const hydrated = hydrateUtilizationRmcValuesFromApi(
      {
        brandSelfCpmactingConcrete: 12,
        productionYear1SelfCpmactingConcrete: 12,
        productionYear2SelfCpmactingConcrete: 12,
        productionYear3SelfCpmactingConcrete: 12,
        brandConcreteWithHighScm: 5,
      },
      defaultsWithSelfCompacting,
    );
    expect(hydrated.brandSelfCpmactingConcrete).toBe('12');
    expect(hydrated.productionYear1SelfCpmactingConcrete).toBe('12');
    expect(hydrated.productionYear2SelfCpmactingConcrete).toBe('12');
    expect(hydrated.productionYear3SelfCpmactingConcrete).toBe('12');
  });
});
