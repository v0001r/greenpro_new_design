import { describe, expect, it } from 'vitest';
import {
  extractAlternativeRawMaterialUnitsFromUrn,
  extractAlternativeRawMaterialsDetailsFromUrn,
  formatAlternativeRawMaterialYearForForm,
  mergeAlternativeUnitsPreservingUi,
} from './rawMaterialsAlternativeUnits';
import {
  buildAlternativeUtilizationUnitsPayload,
  buildUtilizationDetailsForSubmit,
  hasAlternativeRawMaterialsActionableSubmit,
} from './rawMaterialsUtilizationSubmit';

describe('rawMaterialsAlternativeUnits', () => {
  it('formats invalid year as blank', () => {
    expect(formatAlternativeRawMaterialYearForForm(0)).toBe('');
    expect(formatAlternativeRawMaterialYearForForm('')).toBe('');
    expect(formatAlternativeRawMaterialYearForForm(2024)).toBe('2024');
  });

  it('extracts manufacturing units from urn payload', () => {
    const units = extractAlternativeRawMaterialUnitsFromUrn({
      raw_materials_utilization_manufacturing_units: [
        {
          unitName: 'Plant A',
          year: 2024,
          yeardata1: 100,
          yeardata2: 5,
          yeardata3: 5,
        },
      ],
    });
    expect(units).toHaveLength(1);
    expect(units?.[0].unitName).toBe('Plant A');
    expect(units?.[0].year).toBe('2024');
  });

  it('preserves accordion state when merging server units', () => {
    const prev = [
      {
        id: 'local-1',
        isOpen: true,
        unitName: 'Plant A',
        year: '',
        yeardata1: '',
        yeardata2: '',
      },
    ];
    const server = [
      {
        id: 'api-1',
        isOpen: false,
        unitName: 'Plant A',
        year: '2024',
        yeardata1: '10',
        yeardata2: '1',
      },
    ];
    const merged = mergeAlternativeUnitsPreservingUi(prev, server);
    expect(merged[0].isOpen).toBe(true);
    expect(merged[0].year).toBe('2024');
  });

  it('reads utilization details text from urn', () => {
    expect(
      extractAlternativeRawMaterialsDetailsFromUrn({
        raw_materials_utilization: { details: 'Marble slurry used in unit 1' },
      }),
    ).toBe('Marble slurry used in unit 1');
  });
});

describe('rawMaterialsUtilizationSubmit', () => {
  it('does not synthesize details from units', () => {
    expect(
      buildUtilizationDetailsForSubmit(''),
    ).toBe('');
    expect(buildUtilizationDetailsForSubmit('  custom notes  ')).toBe('custom notes');
  });

  it('includes units with consumption data even without unit name', () => {
    const payload = buildAlternativeUtilizationUnitsPayload(
      [{ unitName: '', year: '', yeardata1: '10', yeardata2: '2' }],
      [],
    );
    expect(payload).toHaveLength(1);
    expect(payload[0].unitName).toBe('Manufacturing Unit 1');
    expect(payload[0].yeardata1).toBe(10);
  });

  it('sends null for blank consumption fields', () => {
    const payload = buildAlternativeUtilizationUnitsPayload(
      [{ unitName: 'Plant A', year: '2024', yeardata1: '', yeardata2: '' }],
      [],
    );
    expect(payload).toHaveLength(1);
    expect(payload[0].yeardata1).toBeNull();
    expect(payload[0].yeardata2).toBeNull();
  });
});

describe('hasAlternativeRawMaterialsActionableSubmit', () => {
  const emptyUnit = { unitName: '', year: '', yeardata1: '', yeardata2: '' };

  it('rejects completely empty form with no persisted data', () => {
    expect(
      hasAlternativeRawMaterialsActionableSubmit({
        details: '',
        units: [emptyUnit],
        uploadCount: 0,
        urnData: null,
      }),
    ).toBe(false);
  });

  it('rejects empty form when only supporting documents exist on the server', () => {
    expect(
      hasAlternativeRawMaterialsActionableSubmit({
        details: '',
        units: [emptyUnit],
        uploadCount: 0,
        urnData: {
          raw_materials_utilization_documents: [{ documentOriginalName: 'report.pdf' }],
        },
      }),
    ).toBe(false);
  });

  it('allows save when details textarea is filled', () => {
    expect(
      hasAlternativeRawMaterialsActionableSubmit({
        details: 'Marble slurry used in unit 1',
        units: [emptyUnit],
        uploadCount: 0,
      }),
    ).toBe(true);
  });

  it('allows save when clearing previously saved details', () => {
    expect(
      hasAlternativeRawMaterialsActionableSubmit({
        details: '',
        units: [emptyUnit],
        uploadCount: 0,
        urnData: {
          raw_materials_utilization: [{ details: 'saved notes' }],
        },
      }),
    ).toBe(true);
  });
});
