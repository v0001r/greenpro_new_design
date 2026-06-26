/**
 * Automated scenarios for Product Design, Product Performance, and Raw Materials
 * “at least one field” + document detection (vendor URN forms).
 */
import { describe, expect, it } from 'vitest';
import { FORM_AT_LEAST_ONE_FIELD_MESSAGE } from './formAtLeastOneFieldMessage';
import {
  hasAnyProductDesignFormFieldFilled,
  hasPersistedProductDesignData,
  normalizeProductDesignApiErrorMessage,
  PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE,
  isProductDesignEcoVisionDocument,
  isProductDesignSupportingDocument,
} from './productDesignFormFilled';
import {
  hasAnyProductPerformanceFormFieldFilled,
  hasPersistedProductPerformanceData,
  normalizeProductPerformanceApiErrorMessage,
  PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE,
  isProductPerformanceDocument,
} from './productPerformanceFormFilled';
import {
  canAccessRawMaterialsStepIndex,
  getMaxAccessibleRawMaterialsStepIndex,
  hasAnyRawMaterialsStepFieldFilled,
  hasPersistedRawMaterialsStepData,
  normalizeRawMaterialsApiErrorMessage,
  isRawMaterialsStepUnchangedForResave,
  shouldNoOpAdvanceRawMaterialsStep,
  RAW_MATERIALS_AT_LEAST_ONE_FIELD_MESSAGE,
  type RawMaterialsStepFilledContext,
} from './rawMaterialsStepFilled';

const pdfFile = () => new File(['x'], 'report.pdf', { type: 'application/pdf' });

const emptyRmCtx = (): RawMaterialsStepFilledContext => ({
  urnData: null,
  hazardousRows: [{ productName: '', testReportReference: '' }],
  hazardousFiles: [],
  hazardousDetails: '',
  recycledUnits: [],
  recycledSupportingFiles: [],
  regionalUnits: [],
  regionalSupportingFiles: [],
  rapidlyRenewableUnits: [],
  rapidlyRenewableSupportingFiles: [],
  recoveryUnits: [],
  recoverySupportingFiles: [],
  greenSupplyAwarenessAndEducation: '',
  greenSupplyMeasuresImplemented: '',
  greenSupplySupportingFiles: [],
  formaldehydeRows: [{ productName: '', testReportReference: '' }],
  formaldehydeFiles: [],
  ozoneGwpSupportingFiles: [],
  prohibitedFlameMeasuresImplemented: '',
  prohibitedFlameSupportingFiles: [],
  prohibitedSolventsDetails: '',
  prohibitedSolventsRows: [{ productName: '', testReportReference: '' }],
  prohibitedSolventsSupportingFiles: [],
  quarryingUnits: [],
  quarryingSupportingFiles: [],
  alternativeRawMaterialsDetails: '',
  alternativeRawMaterialUnits: [],
  alternativeRawMaterialsSupportingFiles: [],
  rawMixOptimizationUnits: [],
  rawMixOptimizationSupportingFiles: [],
  additivesUnits: [],
  additivesSupportingFiles: [],
  utilizationRmcValues: {},
  utilizationRmcSupportingFiles: [],
});

describe('Product Design', () => {
  it('PD-01: completely empty form is not filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: '', benefitsAchieved: '' }],
        ecoVisionFiles: [],
        supportingFiles: [],
      })
    ).toBe(false);
  });

  it('PD-02: strategies text alone counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: 'Eco strategy text',
        measuresAndBenefits: [],
        ecoVisionFiles: [],
        supportingFiles: [],
      })
    ).toBe(true);
  });

  it('PD-03: measures column alone counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: 'LED upgrade', benefitsAchieved: '' }],
        ecoVisionFiles: [],
        supportingFiles: [],
      })
    ).toBe(true);
  });

  it('PD-03b: benefits column alone (second field) counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: '', benefitsAchieved: 'ssdfds' }],
        ecoVisionFiles: [],
        supportingFiles: [],
      })
    ).toBe(true);
  });

  it('PD-04: new eco-vision upload counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [],
        ecoVisionFiles: [pdfFile()],
        supportingFiles: [],
      })
    ).toBe(true);
  });

  it('PD-05: new supporting document upload counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [],
        ecoVisionFiles: [],
        supportingFiles: [pdfFile()],
      })
    ).toBe(true);
  });

  it('PD-06: saved supporting document on URN counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [],
        ecoVisionFiles: [],
        supportingFiles: [],
        productDesignDocuments: [
          { documentFormSubsection: 'supporting_documents', documentForm: 'product_design' },
        ],
      })
    ).toBe(true);
  });

  it('PD-07: saved eco-vision document on URN counts as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [],
        ecoVisionFiles: [],
        supportingFiles: [],
        productDesignDocuments: [
          { documentFormSubsection: 'eco_vision_upload', documentForm: 'product_design' },
        ],
      })
    ).toBe(true);
  });

  it('PD-08: persisted data detects strategies on URN', () => {
    expect(
      hasPersistedProductDesignData({
        hasExistingEcoVisionDoc: false,
        hasExistingSupportingDoc: false,
        existingStrategies: 'Saved strategy',
        existingMeasures: [],
      })
    ).toBe(true);
  });

  it('PD-09: shared empty-form message constant', () => {
    expect(PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('PD-10: long API message maps to short toast', () => {
    expect(
      normalizeProductDesignApiErrorMessage(
        'Please fill at least one field (Eco-Vision upload, Strategies, Measures, or Supporting Documents) before saving.'
      )
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('PD-11: eco-vision subsection helper matches upload key', () => {
    expect(isProductDesignEcoVisionDocument({ documentFormSubsection: 'eco_vision_upload' })).toBe(
      true
    );
  });

  it('PD-12: supporting subsection helper matches upload key', () => {
    expect(
      isProductDesignSupportingDocument({ documentFormSubsection: 'supporting_documents' })
    ).toBe(true);
  });
});

describe('Product Performance', () => {
  const defaultProduct = 'Default Widget';

  it('PP-01: empty rows and no files is not filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: defaultProduct, testReportFileName: '' }],
        performanceTestReportFiles: [],
        defaultProductName: defaultProduct,
      })
    ).toBe(false);
  });

  it('PP-02: test report file name alone counts as filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: defaultProduct, testReportFileName: 'lab-report.pdf' }],
        performanceTestReportFiles: [],
        defaultProductName: defaultProduct,
      })
    ).toBe(true);
  });

  it('PP-03: edited product name counts as filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: 'Custom Product', testReportFileName: '' }],
        performanceTestReportFiles: [],
        defaultProductName: defaultProduct,
      })
    ).toBe(true);
  });

  it('PP-04: new file upload counts as filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [],
        performanceTestReportFiles: [pdfFile()],
      })
    ).toBe(true);
  });

  it('PP-05: saved performance document on URN counts as filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: defaultProduct, testReportFileName: '' }],
        performanceTestReportFiles: [],
        defaultProductName: defaultProduct,
        urnData: {
          product_performance_documents: [
            {
              documentForm: 'product_performance',
              documentFormSubsection: 'products_test_report',
            },
          ],
        },
      })
    ).toBe(true);
  });

  it('PP-06: persisted data with existing test reports', () => {
    expect(
      hasPersistedProductPerformanceData({
        hasExistingPerformanceDocs: false,
        existingTestReports: [{ productName: 'X', testReportFileName: 'r.pdf' }],
      })
    ).toBe(true);
  });

  it('PP-07: persisted data with documents only', () => {
    expect(
      hasPersistedProductPerformanceData({
        hasExistingPerformanceDocs: true,
        existingTestReports: [],
      })
    ).toBe(true);
  });

  it('PP-08: shared empty-form message constant', () => {
    expect(PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('PP-09: long API message maps to short toast', () => {
    expect(
      normalizeProductPerformanceApiErrorMessage(
        'Please fill at least one field (test report row or file upload) before saving.'
      )
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('PP-10: performance document helper matches test report subsection', () => {
    expect(
      isProductPerformanceDocument({
        documentForm: 'product_performance',
        documentFormSubsection: 'products_test_report',
      })
    ).toBe(true);
  });
});

describe('Raw Materials — all steps', () => {
  const steps = [
    'hazardous-substances',
    'recycled-content',
    'regional-materials',
    'rapidly-renewable-materials',
    'green-supply-chain-management',
    'formaldehyde-elimination',
    'solar-recovery',
    'ozone-gwp-elimination',
    'flame-retardants-elimination',
    'prohibited-solvents-elimination',
    'quarrying-impact-reduction',
    'alternative-raw-materials',
    'raw-mix-optimization',
    'additives',
    'rmc-alternative-materials',
  ] as const;

  it('RM-00: all steps empty context returns false', () => {
    for (const stepId of steps) {
      expect(hasAnyRawMaterialsStepFieldFilled(stepId, emptyRmCtx())).toBe(false);
    }
  });

  it('RM-01: hazardous details text counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyRmCtx(),
        hazardousDetails: 'No lead in components',
      })
    ).toBe(true);
  });

  it('RM-02: hazardous product name only counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyRmCtx(),
        hazardousRows: [{ productName: 'Paint A', testReportReference: '' }],
      })
    ).toBe(true);
  });

  it('RM-03: recycled yeardata zero counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('recycled-content', {
        ...emptyRmCtx(),
        recycledUnits: [{ unitName: '', year: '', unit1: 1, yeardata1: '0', unit2: 1, yeardata2: '' }],
      })
    ).toBe(true);
  });

  it('RM-03b: recycled unit name only counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('recycled-content', {
        ...emptyRmCtx(),
        recycledUnits: [{ unitName: 'Plant 1', year: '', unit1: 0, yeardata1: 0, unit2: 0, yeardata2: 0 }],
      })
    ).toBe(true);
  });

  it('RM-04: green supply awareness only counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('green-supply-chain-management', {
        ...emptyRmCtx(),
        greenSupplyAwarenessAndEducation: 'Training program',
      })
    ).toBe(true);
  });

  it('RM-05: ozone step with new PDF upload counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('ozone-gwp-elimination', {
        ...emptyRmCtx(),
        ozoneGwpSupportingFiles: [pdfFile()],
      })
    ).toBe(true);
  });

  it('RM-06: alternative raw materials unit name counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('alternative-raw-materials', {
        ...emptyRmCtx(),
        alternativeRawMaterialUnits: [{ unitName: 'Unit A', year: '2026', yeardata1: '', yeardata2: '' }],
      })
    ).toBe(true);
  });

  it('RM-07: RMC utilization value counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('rmc-alternative-materials', {
        ...emptyRmCtx(),
        utilizationRmcValues: { cement: '12' },
      })
    ).toBe(true);
  });

  it('RM-08: persisted hazardous details on URN counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyRmCtx(),
        urnData: { raw_materials_hazardous: [{ details: 'saved details' }] },
      })
    ).toBe(true);
  });

  it('RM-09: persisted recycled content on URN counts as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('recycled-content', {
        ...emptyRmCtx(),
        urnData: { raw_materials_recycled_content: [{ unitName: 'U1' }] },
      })
    ).toBe(true);
  });

  it('RM-10: persisted alternative manufacturing units count as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('alternative-raw-materials', {
        ...emptyRmCtx(),
        urnData: {
          raw_materials_utilization_manufacturing_units: [{ unitName: 'ssdfdf', year: 2026 }],
        },
      })
    ).toBe(true);
  });

  it('RM-11: shared empty-form message constant', () => {
    expect(RAW_MATERIALS_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('RM-12: long API message maps to short toast', () => {
    expect(
      normalizeRawMaterialsApiErrorMessage(
        'Please fill at least one field or upload at least one document before saving.'
      )
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('RM-12b: legacy hazardous nothing-saved message maps to short toast', () => {
    expect(
      normalizeRawMaterialsApiErrorMessage(
        'Nothing was saved for hazardous substances. Add test details, a product row, or upload a file.'
      )
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('RM-12c: empty hazardous product placeholders on URN do not count as filled', () => {
    expect(
      hasAnyRawMaterialsStepFieldFilled('hazardous-substances', {
        ...emptyRmCtx(),
        urnData: { raw_materials_hazardous_products: [{ productsName: '  ', productsTestReport: '' }] },
      })
    ).toBe(false);
  });

  it('RM-15: repeat save — hazardous docs only, empty form → no-op advance', () => {
    expect(
      shouldNoOpAdvanceRawMaterialsStep('hazardous-substances', {
        ...emptyRmCtx(),
        urnData: {
          raw_materials_hazardous_products_documents: [{ documentOriginalName: 'saved.pdf' }],
        },
      })
    ).toBe(true);
  });

  it('RM-15b: cleared hazardous form while server has text → not unchanged', () => {
    expect(
      isRawMaterialsStepUnchangedForResave('hazardous-substances', {
        ...emptyRmCtx(),
        hazardousDetails: '',
        urnData: { raw_materials_hazardous: { details: 'saved details' } },
      })
    ).toBe(false);
  });

  it('RM-16: ozone step with persisted docs only → no-op advance', () => {
    expect(
      shouldNoOpAdvanceRawMaterialsStep('ozone-gwp-elimination', {
        ...emptyRmCtx(),
        urnData: {
          raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents: [
            { documentLink: '/files/ozone.pdf' },
          ],
        },
      })
    ).toBe(true);
  });

  it('RM-13: hasPersisted per step — green supply text', () => {
    expect(
      hasPersistedRawMaterialsStepData('green-supply-chain-management', {
        raw_materials_green_supply: { awarenessAndEducation: 'Yes' },
      })
    ).toBe(true);
  });

  it('RM-14: hasPersisted per step — flame measures', () => {
    expect(
      hasPersistedRawMaterialsStepData('flame-retardants-elimination', {
        raw_materials_elimination_of_prohibited_flame: { measuresImplemented: 'Phase out HBCD' },
      })
    ).toBe(true);
  });

  it('RM-17: sequential step unlock — step 2 only after step 1 saved', () => {
    const forms = [{ id: 'hazardous-substances' }, { id: 'recycled-content' }] as const;
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, {})).toBe(0);
    expect(canAccessRawMaterialsStepIndex(1, forms, {})).toBe(false);
    const urnWithStep1 = { raw_materials_hazardous_products: [{ productsName: 'Lead-free' }] };
    expect(getMaxAccessibleRawMaterialsStepIndex(forms, urnWithStep1)).toBe(1);
    expect(canAccessRawMaterialsStepIndex(1, forms, urnWithStep1)).toBe(true);
  });
});
