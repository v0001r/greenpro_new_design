import { describe, expect, it } from 'vitest';
import { FORM_AT_LEAST_ONE_FIELD_MESSAGE } from './formAtLeastOneFieldMessage';
import {
  canAccessRawMaterialsStepIndex,
  getMaxAccessibleRawMaterialsStepIndex,
  hasAnyRawMaterialsStepFieldFilled,
  hasPersistedRawMaterialsStepData,
  hasRawMaterialsStepActionableSubmit,
  isRawMaterialsStepCompleteForUnlock,
  isRawMaterialsStepUnchangedForResave,
  RAW_MATERIALS_AT_LEAST_ONE_FIELD_MESSAGE,
  shouldNoOpAdvanceRawMaterialsStep,
} from './rawMaterialsStepFilled';

const emptyCtx = {
  urnData: null,
  hazardousRows: [{ productName: '', testReportReference: '' }],
  hazardousFiles: [] as File[],
  hazardousDetails: '',
  recycledUnits: [],
  recycledSupportingFiles: [] as File[],
  regionalUnits: [],
  regionalSupportingFiles: [] as File[],
  rapidlyRenewableUnits: [],
  rapidlyRenewableSupportingFiles: [] as File[],
  recoveryUnits: [],
  recoverySupportingFiles: [] as File[],
  greenSupplyAwarenessAndEducation: '',
  greenSupplyMeasuresImplemented: '',
  greenSupplySupportingFiles: [] as File[],
  formaldehydeRows: [{ productName: '', testReportReference: '' }],
  formaldehydeFiles: [] as File[],
  ozoneGwpSupportingFiles: [] as File[],
  prohibitedFlameMeasuresImplemented: '',
  prohibitedFlameSupportingFiles: [] as File[],
  prohibitedSolventsDetails: '',
  prohibitedSolventsRows: [{ productName: '', testReportReference: '' }],
  prohibitedSolventsSupportingFiles: [] as File[],
  quarryingUnits: [],
  quarryingSupportingFiles: [] as File[],
  alternativeRawMaterialsDetails: '',
  alternativeRawMaterialUnits: [],
  alternativeRawMaterialsSupportingFiles: [] as File[],
  rawMixOptimizationUnits: [],
  rawMixOptimizationSupportingFiles: [] as File[],
  additivesUnits: [],
  additivesSupportingFiles: [] as File[],
  utilizationRmcValues: {},
  utilizationRmcSupportingFiles: [] as File[],
};

describe('hasAnyRawMaterialsStepFieldFilled', () => {
  it('returns false for empty hazardous step', () => {
    expect(hasAnyRawMaterialsStepFieldFilled('hazardous-substances', emptyCtx)).toBe(false);
  });

  it('returns true when hazardous row has test report reference only (second column)', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyCtx,
        hazardousRows: [{ productName: '', testReportReference: 'TR-99' }],
      })
    ).toBe(true);
  });

  it('returns true when hazardous row has product name only', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyCtx,
        hazardousRows: [{ productName: 'Item A', testReportReference: '' }],
      })
    ).toBe(true);
  });

  it('returns true when step has a new upload', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('recycled-content', {
        ...emptyCtx,
        recycledSupportingFiles: [{ name: 'data.pdf' } as File],
      })
    ).toBe(true);
  });

  it('does not treat empty hazardous product rows on URN as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyCtx,
        urnData: {
          raw_materials_hazardous_products: [{ productsName: '', productsTestReport: '' }],
        },
      })
    ).toBe(false);
  });

  it('no-op advance when only hazardous documents exist on URN and form is empty', () => {
    expect(
      shouldNoOpAdvanceRawMaterialsStep('hazardous-substances', {
        ...emptyCtx,
        urnData: {
          raw_materials_hazardous_products_documents: [
            { documentOriginalName: 'report.pdf', documentFormSubsection: 'products_test_report' },
          ],
        },
      })
    ).toBe(true);
  });

  it('does not no-op when vendor cleared form but server still has details', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('hazardous-substances', {
        ...emptyCtx,
        hazardousDetails: '',
        hazardousRows: [{ productName: '', testReportReference: '' }],
        urnData: {
          raw_materials_hazardous: [{ details: 'asdasdasd' }],
          raw_materials_hazardous_products: [
            { productsName: 'food product', productsTestReport: 'uncertified-products-test-cases' },
          ],
        },
      })
    ).toBe(false);
  });

  it('no-op when saved recycled supporting document exists and unit form is empty', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('recycled-content', {
        ...emptyCtx,
        recycledUnits: [
          { unitName: '', year: '', unit1: 1, yeardata1: '', unit2: 1, yeardata2: '' },
        ],
        urnData: {
          raw_materials_recycled_content_documents: [
            {
              documentOriginalName: 'report.pdf',
              documentFormSubsection: 'supporting_documents',
            },
          ],
        },
      })
    ).toBe(true);
  });

  it('no-op when saved hazardous document exists and form fields are empty', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('hazardous-substances', {
        ...emptyCtx,
        urnData: {
          raw_materials_hazardous: { details: 'old details on server' },
          raw_materials_hazardous_products_documents: [
            { documentOriginalName: 'report.pdf' },
          ],
        },
      })
    ).toBe(true);
  });

  it('does not no-op when vendor adds new hazardous upload', () => {
    expect(
      shouldNoOpAdvanceRawMaterialsStep('hazardous-substances', {
        ...emptyCtx,
        urnData: {
          raw_materials_hazardous_products_documents: [{ documentOriginalName: 'old.pdf' }],
        },
        hazardousFiles: [{ name: 'new.pdf', type: 'application/pdf' } as File],
      })
    ).toBe(false);
  });

  it('does not treat empty green supply placeholder array on URN as persisted', () => {
    const urn = { raw_materials_green_supply: [{}] };
    expect(hasPersistedRawMaterialsStepData('green-supply-chain-management', urn)).toBe(false);
    expect(
      isRawMaterialsStepUnchangedForResave('green-supply-chain-management', {
        ...emptyCtx,
        urnData: urn,
      })
    ).toBe(false);
  });

  it('does not treat empty recycled content placeholder array on URN as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('recycled-content', {
        raw_materials_recycled_content: [{ unitName: '', year: 0, unit1: 1, yeardata1: 0 }],
      })
    ).toBe(false);
  });

  it('sequential unlock stays on step 1 when URN only has empty placeholders', () => {
    const forms = [
      { id: 'hazardous-substances' },
      { id: 'recycled-content' },
      { id: 'regional-materials' },
    ] as const;
    const urnWithEmptyPlaceholders = {
      raw_materials_recycled_content: [{}],
      raw_materials_regional_materials: [{ unitName: '' }],
    };
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, urnWithEmptyPlaceholders)).toBe(0);
    expect(canAccessRawMaterialsStepIndex(1, forms, urnWithEmptyPlaceholders)).toBe(false);
  });

  it('sequential unlock advances only through meaningfully saved steps', () => {
    const forms = [
      { id: 'hazardous-substances' },
      { id: 'recycled-content' },
      { id: 'regional-materials' },
    ] as const;
    const urnWithStep1 = {
      raw_materials_hazardous: { details: 'Lead-free verification complete' },
      raw_materials_recycled_content: [{}],
    };
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, urnWithStep1)).toBe(1);
    expect(canAccessRawMaterialsStepIndex(2, forms, urnWithStep1)).toBe(false);
  });

  it('empty green supply form blocks save (shows empty-form message path)', () => {
    const ctx = {
      ...emptyCtx,
      urnData: { raw_materials_green_supply: [{ awarenessAndEducation: '', measuresImplemented: '' }] },
    };
    expect(hasRawMaterialsStepActionableSubmit('green-supply-chain-management', ctx)).toBe(false);
    expect(isRawMaterialsStepUnchangedForResave('green-supply-chain-management', ctx)).toBe(false);
    expect(RAW_MATERIALS_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('flame retardants: supporting documents on URN count as persisted step data', () => {
    expect(
      hasPersistedRawMaterialsStepData('flame-retardants-elimination', {
        raw_materials_elimination_of_prohibited_flame_documents: [
          { documentOriginalName: 'report.pdf', documentFormSubsection: 'supporting_documents' },
        ],
      }),
    ).toBe(true);
  });

  it('flame retardants: measures text alone is actionable without upload', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('flame-retardants-elimination', {
        ...emptyCtx,
        prohibitedFlameMeasuresImplemented: 'Proper disposal via licensed vendor',
      })
    ).toBe(true);
  });

  it('flame retardants: does not no-op advance when only documents exist on server', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('flame-retardants-elimination', {
        ...emptyCtx,
        urnData: {
          raw_materials_elimination_of_prohibited_flame_documents: [
            { documentOriginalName: 'report.pdf', documentFormSubsection: 'supporting_documents' },
          ],
        },
      })
    ).toBe(false);
  });

  it('flame retardants: measures on URN (array shape) count as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('flame-retardants-elimination', {
        raw_materials_elimination_of_prohibited_flame: [
          { measuresImplemented: 'Licensed disposal vendor' },
        ],
      })
    ).toBe(true);
  });

  it('prohibited solvents: details on URN (array shape) count as persisted without documents', () => {
    expect(
      hasPersistedRawMaterialsStepData('prohibited-solvents-elimination', {
        raw_materials_elimination_of_prohibited_flame_solvents: [{ details: 'Water-based solvents only' }],
      })
    ).toBe(true);
  });

  it('prohibited solvents: supporting documents on URN count as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('prohibited-solvents-elimination', {
        raw_materials_elimination_of_prohibited_flame_solvents_documents: [
          { documentOriginalName: 'report.pdf', documentFormSubsection: 'supporting_documents' },
        ],
      }),
    ).toBe(true);
  });

  it('prohibited solvents: partial product row alone is actionable submit', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('prohibited-solvents-elimination', {
        ...emptyCtx,
        prohibitedSolventsRows: [{ productName: '44334', testReportReference: '' }],
      })
    ).toBe(true);
  });

  it('prohibited solvents: clearing saved details is actionable submit', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('prohibited-solvents-elimination', {
        ...emptyCtx,
        urnData: {
          raw_materials_elimination_of_prohibited_flame_solvents: [{ details: 'eewrreeeseefgrgr' }],
        },
        prohibitedSolventsDetails: '',
      })
    ).toBe(true);
  });

  it('alternative raw materials: details textarea alone is actionable submit', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('alternative-raw-materials', {
        ...emptyCtx,
        alternativeRawMaterialsDetails: 'Marble slurry used in unit 1',
      })
    ).toBe(true);
  });

  it('alternative raw materials: empty form is not actionable submit', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('alternative-raw-materials', {
        ...emptyCtx,
        alternativeRawMaterialsDetails: '',
        alternativeRawMaterialUnits: [{ unitName: '', year: '', yeardata1: '', yeardata2: '' }],
      })
    ).toBe(false);
  });

  it('alternative raw materials: empty form with server docs only is not actionable submit', () => {
    expect(
      hasRawMaterialsStepActionableSubmit('alternative-raw-materials', {
        ...emptyCtx,
        urnData: {
          raw_materials_utilization_documents: [{ documentOriginalName: 'report.pdf' }],
        },
      })
    ).toBe(false);
  });

  it('alternative raw materials: does not treat placeholder manufacturing units on URN as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('alternative-raw-materials', {
        raw_materials_utilization: [{ details: '' }],
        raw_materials_utilization_manufacturing_units: [
          { unitName: '', year: 0, yeardata1: 0, yeardata2: 0 },
        ],
      })
    ).toBe(false);
  });

  it('clientPersistedStepIds unlocks next raw materials step before URN reflects text-only save', () => {
    const flameAndSolvents = [
      { id: 'flame-retardants-elimination' },
      { id: 'prohibited-solvents-elimination' },
    ] as const;
    const client = new Set(['flame-retardants-elimination']);
    expect(hasPersistedRawMaterialsStepData('flame-retardants-elimination', null, client)).toBe(true);
    expect(getMaxAccessibleRawMaterialsStepIndex([...flameAndSolvents], null, { clientPersistedStepIds: client })).toBe(1);
    expect(canAccessRawMaterialsStepIndex(1, [...flameAndSolvents], null, { clientPersistedStepIds: client })).toBe(true);
  });

  it('does not unlock the next step from unsaved partial draft data on the current step', () => {
    const forms = [
      { id: 'hazardous-substances' },
      { id: 'recycled-content' },
      { id: 'regional-materials' },
    ] as const;
    const urnWithStep1 = { raw_materials_hazardous_products: [{ productsName: 'Lead-free' }] };
    const ctx = {
      ...emptyCtx,
      urnData: urnWithStep1,
      recycledUnits: [
        {
          unitName: 'Plant A',
          year: '2024',
          unit1: 1,
          yeardata1: 10,
          unit2: 1,
          yeardata2: 5,
        },
      ],
    };
    expect(
      getMaxAccessibleRawMaterialsStepIndex(forms, urnWithStep1, {
        draftCtx: ctx,
        activeStepIndex: 1,
      }),
    ).toBe(1);
    expect(
      canAccessRawMaterialsStepIndex(2, forms, urnWithStep1, {
        draftCtx: ctx,
        activeStepIndex: 1,
      }),
    ).toBe(false);
  });

  it('does not unlock the next step when only supporting documents are selected (not yet saved)', () => {
    const forms = [{ id: 'regional-materials' }, { id: 'rapidly-renewable-materials' }] as const;
    const file = new File(['x'], 'regional.pdf', { type: 'application/pdf' });
    const ctx = {
      ...emptyCtx,
      regionalSupportingFiles: [file],
    };
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, {}, { draftCtx: ctx, activeStepIndex: 0 })).toBe(0);
    expect(
      canAccessRawMaterialsStepIndex(1, forms, {}, { draftCtx: ctx, activeStepIndex: 0 }),
    ).toBe(false);
  });

  it('does not unlock the next step when hazardous table has only one column filled', () => {
    const forms = [{ id: 'hazardous-substances' }, { id: 'recycled-content' }] as const;
    const ctx = {
      ...emptyCtx,
      hazardousRows: [{ productName: '', testReportReference: 'report-a.pdf' }],
    };
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, {}, { draftCtx: ctx, activeStepIndex: 0 })).toBe(0);
  });

  it('blocks no-op advance when recycled content rows were cleared after save', () => {
    const urnWithStep2 = {
      raw_materials_recycled_content: [
        { unitName: 'Plant A', year: 2024, unit1: 1, yeardata1: 12, unit2: 1, yeardata2: 4 },
      ],
    };
    const ctx = {
      ...emptyCtx,
      urnData: urnWithStep2,
      recycledUnits: [],
    };
    expect(isRawMaterialsStepUnchangedForResave('recycled-content', ctx)).toBe(false);
    expect(
      isRawMaterialsStepCompleteForUnlock('recycled-content', urnWithStep2, ctx, undefined, {
        activeStepIndex: 1,
        stepIndex: 1,
      }),
    ).toBe(false);
  });

  it('treats meaningful regional unit rows as persisted step data', () => {
    expect(
      hasPersistedRawMaterialsStepData('regional-materials', {
        raw_materials_regional_materials: [
          { unitName: '', year: 0, unit1: 1, yeardata1: 0, unit2: 1, yeardata2: 0 },
        ],
      }),
    ).toBe(false);
    expect(
      hasPersistedRawMaterialsStepData('regional-materials', {
        raw_materials_regional_materials: [
          { unitName: 'Plant A', year: 2024, unit1: 1, yeardata1: 12, unit2: 1, yeardata2: 4 },
        ],
      }),
    ).toBe(true);
  });

  it('no-op advance when green supply supporting document exists and text fields are empty', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('green-supply-chain-management', {
        ...emptyCtx,
        urnData: {
          raw_materials_green_supply_documents: [
            { documentOriginalName: 'policy.pdf', documentFormSubsection: 'supporting_documents' },
          ],
        },
      })
    ).toBe(true);
  });

  it('visited step indices keep previously opened steps clickable after refresh', () => {
    const forms = [
      { id: 'flame-retardants-elimination' },
      { id: 'prohibited-solvents-elimination' },
      { id: 'quarrying' },
    ] as const;
    const urnWithStep9Only = {
      raw_materials_elimination_of_prohibited_flame: [{ measuresImplemented: 'Licensed disposal' }],
    };
    const visited = new Set([0, 1, 2]);
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, urnWithStep9Only, { visitedStepIndices: visited })).toBe(2);
    expect(
      canAccessRawMaterialsStepIndex(2, forms, urnWithStep9Only, { visitedStepIndices: visited }),
    ).toBe(true);
  });

  it('raw mix optimization: supporting documents on URN count as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('raw-mix-optimization', {
        raw_materials_optimization_of_raw_mix_documents: [
          { documentOriginalName: 'mix.pdf', documentFormSubsection: 'supporting_documents' },
        ],
      }),
    ).toBe(true);
  });

  it('additives: nested units array shape counts as persisted', () => {
    expect(
      hasPersistedRawMaterialsStepData('additives', {
        raw_materials_additives: [
          {
            units: [{ unitName: 'Plant A', year: 2024, yeardata1: 10, yeardata2: 5 }],
          },
        ],
      }),
    ).toBe(true);
  });
});
