import { describe, expect, it } from 'vitest';
import {
  buildRawMixOptimizationUnitsPayload,
  extractRawMixOptimizationUnitsFromUrn,
  formatRawMixOptimizationYearForForm,
  getRawMixReductionPercentForForm,
  mergeRawMixOptimizationUnitsPreservingUi,
} from './rawMaterialsRawMixOptimization';

describe('rawMaterialsRawMixOptimization', () => {
  it('formats invalid year as blank', () => {
    expect(formatRawMixOptimizationYearForForm(0)).toBe('');
    expect(formatRawMixOptimizationYearForForm(2023)).toBe('2023');
  });

  it('extracts units from urn payload', () => {
    const units = extractRawMixOptimizationUnitsFromUrn({
      raw_materials_optimization_of_raw_mix: [
        {
          unitName: 'Kiln 1',
          year: 2024,
          yeardata1: 200,
          yeardata2: 40,
        },
      ],
    });
    expect(units).toHaveLength(1);
    expect(units?.[0].unitName).toBe('Kiln 1');
    expect(units?.[0].year).toBe('2024');
  });

  it('preserves accordion state when merging server units', () => {
    const prev = [
      {
        id: 'local-1',
        isOpen: true,
        unitName: 'Kiln 1',
        year: '',
        yeardata1: '',
        yeardata2: '',
      },
    ];
    const server = [
      {
        id: 'api-1',
        isOpen: false,
        unitName: 'Kiln 1',
        year: '2024',
        yeardata1: '200',
        yeardata2: '40',
      },
    ];
    const merged = mergeRawMixOptimizationUnitsPreservingUi(prev, server);
    expect(merged[0].isOpen).toBe(true);
    expect(merged[0].yeardata1).toBe('200');
  });

  it('includes units with consumption data even without unit name', () => {
    const payload = buildRawMixOptimizationUnitsPayload([
      { unitName: '', year: '', yeardata1: '100', yeardata2: '20' },
    ]);
    expect(payload).toHaveLength(1);
    expect(payload[0].unitName).toBe('Manufacturing Unit 1');
    expect(payload[0].yeardata1).toBe(100);
    expect(payload[0].yeardata2).toBe(20);
  });

  it('hydrates API zero quantities as explicit zero form fields', () => {
    const units = extractRawMixOptimizationUnitsFromUrn({
      raw_materials_optimization_of_raw_mix: [
        { unitName: 'Kiln 1', year: 2024, yeardata1: 0, yeardata2: 0, yeardata3: 0 },
      ],
    });
    expect(units?.[0].yeardata1).toBe('0');
    expect(units?.[0].yeardata2).toBe('0');
    expect(units?.[0].yeardata3).toBeUndefined();
  });

  it('does not coerce empty limestone fields to zero on submit', () => {
    const payload = buildRawMixOptimizationUnitsPayload([
      { unitName: 'Kiln 1', year: '2024', yeardata1: '', yeardata2: '' },
    ]);
    expect(payload).toHaveLength(1);
    expect(payload[0].yeardata1).toBeNull();
    expect(payload[0].yeardata2).toBeNull();
    expect(payload[0].yeardata3).toBe(0);
  });

  it('shows blank reduction until both limestone quantities are entered', () => {
    expect(getRawMixReductionPercentForForm({ yeardata1: '', yeardata2: '' })).toBe('');
    expect(getRawMixReductionPercentForForm({ yeardata1: '100', yeardata2: '' })).toBe('');
    expect(getRawMixReductionPercentForForm({ yeardata1: '100', yeardata2: '25' })).toBe('25.00');
  });
});
