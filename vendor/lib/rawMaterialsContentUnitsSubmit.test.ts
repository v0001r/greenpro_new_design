import { describe, expect, it } from 'vitest';
import {
  buildRawMaterialsContentUnitsPayloadForSubmit,
  hydrateContentUnitYeardataFieldsFromApi,
  hydrateContentUnitYeardataFromApi,
  hydrateRawMaterialsQuantityForForm,
  parseRawMaterialsQuantityFromApi,
} from './rawMaterialsContentUnitsSubmit';

describe('buildRawMaterialsContentUnitsPayloadForSubmit', () => {
  it('does not include cleared unit name from a prior API row', () => {
    const payload = buildRawMaterialsContentUnitsPayloadForSubmit([
      {
        unitName: '',
        year: 2026,
        unit1: 1,
        yeardata1: '',
        unit2: 2,
        yeardata2: '',
      },
    ]);
    expect(payload).toEqual([
      {
        unitName: '',
        year: 2026,
        unit1: 1,
        yeardata1: null,
        unit2: 2,
        yeardata2: null,
      },
    ]);
    expect(payload.some((row) => row.unitName === 'ssfsddf')).toBe(false);
  });

  it('omits completely empty rows', () => {
    expect(
      buildRawMaterialsContentUnitsPayloadForSubmit([
        { unitName: '', year: '', unit1: 0, yeardata1: '', unit2: 0, yeardata2: '' },
      ])
    ).toEqual([]);
  });

  it('keeps rows with unit name only', () => {
    expect(
      buildRawMaterialsContentUnitsPayloadForSubmit([
        { unitName: 'Plant A', year: 2026, unit1: 0, yeardata1: '', unit2: 0, yeardata2: '' },
      ])
    ).toEqual([
      { unitName: 'Plant A', year: 2026, unit1: 0, yeardata1: null, unit2: 0, yeardata2: null },
    ]);
  });

  it('treats explicit zero in yeardata as a filled field without coercing empty fields to zero', () => {
    expect(
      buildRawMaterialsContentUnitsPayloadForSubmit([
        { unitName: '', year: '', unit1: 1, yeardata1: '0', unit2: 1, yeardata2: '' },
      ])
    ).toEqual([
      { unitName: '', year: 0, unit1: 1, yeardata1: 0, unit2: 1, yeardata2: null },
    ]);
  });

  it('does not auto-send current year when year is unselected', () => {
    expect(
      buildRawMaterialsContentUnitsPayloadForSubmit([
        { unitName: 'Plant A', year: '', unit1: 1, yeardata1: '0', unit2: 1, yeardata2: '' },
      ])
    ).toEqual([
      { unitName: 'Plant A', year: 0, unit1: 1, yeardata1: 0, unit2: 1, yeardata2: null },
    ]);
  });
});

describe('raw materials quantity hydration', () => {
  it('parseRawMaterialsQuantityFromApi preserves zero', () => {
    expect(parseRawMaterialsQuantityFromApi(0)).toBe(0);
    expect(parseRawMaterialsQuantityFromApi('0')).toBe(0);
    expect(parseRawMaterialsQuantityFromApi('')).toBeUndefined();
    expect(parseRawMaterialsQuantityFromApi(null)).toBeUndefined();
  });

  it('hydrateRawMaterialsQuantityForForm shows zero as blank in inputs', () => {
    expect(hydrateRawMaterialsQuantityForForm(0)).toBe('');
    expect(hydrateRawMaterialsQuantityForForm('0')).toBe('');
    expect(hydrateRawMaterialsQuantityForForm('')).toBe('');
    expect(hydrateRawMaterialsQuantityForForm(null)).toBe('');
    expect(hydrateRawMaterialsQuantityForForm(12.5)).toBe('12.5');
  });

  it('hydrateContentUnitYeardataFromApi distinguishes explicit zero from unset fields', () => {
    expect(hydrateContentUnitYeardataFromApi({ yeardata1: 0, yeardata2: null }, 'yeardata1')).toBe('0');
    expect(hydrateContentUnitYeardataFromApi({ yeardata1: 0, yeardata2: null }, 'yeardata2')).toBe('');
    expect(hydrateContentUnitYeardataFromApi({ yeardata1: 0, yeardata2: 0 }, 'yeardata1')).toBe('');
    expect(hydrateContentUnitYeardataFromApi({ yeardata1: 0, yeardata2: 0 }, 'yeardata2')).toBe('');

    expect(hydrateContentUnitYeardataFromApi({ yeardata1: 12, yeardata2: null }, 'yeardata1')).toBe('12');
    expect(hydrateContentUnitYeardataFieldsFromApi({ yeardata1: 0, yeardata2: null })).toEqual({
      yeardata1: '0',
      yeardata2: '',
    });
  });
});
