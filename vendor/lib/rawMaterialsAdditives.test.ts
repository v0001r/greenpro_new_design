import { describe, expect, it } from 'vitest';
import {
  buildAdditivesUnitsPayload,
  extractAdditivesUnitsFromUrn,
  formatAdditivesPercentDisplay,
  formatAdditivesQuantityForForm,
  mergeAdditivesUnitsPreservingUi,
  normalizeAdditivesUnitFromApi,
} from './rawMaterialsAdditives';

describe('rawMaterialsAdditives', () => {
  it('formats zero quantities for display after save', () => {
    expect(formatAdditivesQuantityForForm(0)).toBe('0');
    expect(formatAdditivesQuantityForForm('')).toBe('');
    expect(formatAdditivesQuantityForForm(12)).toBe('12');
  });

  it('normalizes API row preserving explicit zero quantities', () => {
    const unit = normalizeAdditivesUnitFromApi(
      { unitName: 'Plant A', year: 0, year1: 0, year2: 0 },
      0,
    );
    expect(unit.unitName).toBe('Plant A');
    expect(unit.year).toBe('');
    expect(unit.ppcProduced).toBe('0');
    expect(unit.ppcFlyAshUsed).toBe('0');
  });

  it('extracts units from urn payload', () => {
    const units = extractAdditivesUnitsFromUrn({
      raw_materials_additives: [{ unitName: 'Kiln', year: 2024, year1: 10, year2: 2 }],
    });
    expect(units).toHaveLength(1);
    expect(units?.[0].ppcProduced).toBe('10');
  });

  it('preserves accordion state on merge', () => {
    const merged = mergeAdditivesUnitsPreservingUi(
      [{ id: 'a', isOpen: true, unitName: 'Kiln', year: '', ppcProduced: '', ppcFlyAshUsed: '', pscProduced: '', pscSlagUsed: '', cocProduced: '', cocAdditivesUsed: '', ppcDescription: '', pscDescription: '', cocDescription: '' }],
      [{ id: 'b', isOpen: false, unitName: 'Kiln', year: '2024', ppcProduced: '10', ppcFlyAshUsed: '2', pscProduced: '', pscSlagUsed: '', cocProduced: '', cocAdditivesUsed: '', ppcDescription: '', pscDescription: '', cocDescription: '' }],
    );
    expect(merged[0].isOpen).toBe(true);
    expect(merged[0].year).toBe('2024');
  });

  it('includes units with consumption data without unit name', () => {
    const payload = buildAdditivesUnitsPayload([
      {
        unitName: '',
        year: '',
        ppcProduced: '100',
        ppcFlyAshUsed: '25',
        pscProduced: '',
        pscSlagUsed: '',
        cocProduced: '',
        cocAdditivesUsed: '',
        ppcDescription: '',
        pscDescription: '',
        cocDescription: '',
      },
    ]);
    expect(payload).toHaveLength(1);
    expect(payload[0].unitName).toBe('Manufacturing Unit 1');
    expect(payload[0].year1).toBe(100);
  });

  it('shows blank percent when inputs are empty', () => {
    expect(formatAdditivesPercentDisplay('', '', '0.00')).toBe('');
    expect(formatAdditivesPercentDisplay('2', '10', '20.00')).toBe('20.00');
  });
});
