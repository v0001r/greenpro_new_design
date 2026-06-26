import { describe, expect, it } from 'vitest';
import { FORM_AT_LEAST_ONE_FIELD_MESSAGE } from './formAtLeastOneFieldMessage';
import {
  hasAnyProductDesignFormFieldFilled,
  normalizeProductDesignApiErrorMessage,
  PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE,
} from './productDesignFormFilled';

describe('productDesignFormFilled', () => {
  it('counts saved supporting documents as a filled field', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: '', benefitsAchieved: '' }],
        ecoVisionFiles: [],
        supportingFiles: [],
        productDesignDocuments: [
          { documentFormSubsection: 'supporting_documents', documentForm: 'product_design' },
        ],
      })
    ).toBe(true);
  });

  it('counts benefits column only (second field) as filled', () => {
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: '', benefitsAchieved: 'ssdfds' }],
        ecoVisionFiles: [],
        supportingFiles: [],
      })
    ).toBe(true);
  });

  it('does not map partial-row API errors to empty-form toast', () => {
    expect(
      normalizeProductDesignApiErrorMessage('Measures implemented is required when benefits are filled')
    ).not.toBe(PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('counts pending supporting file uploads as a filled field', () => {
    const file = new File(['x'], 'report.pdf', { type: 'application/pdf' });
    expect(
      hasAnyProductDesignFormFieldFilled({
        strategiesText: '',
        measuresAndBenefits: [],
        ecoVisionFiles: [],
        supportingFiles: [file],
      })
    ).toBe(true);
  });

  it('uses shared empty-form message constant', () => {
    expect(PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });

  it('normalizes long API empty-form messages', () => {
    expect(
      normalizeProductDesignApiErrorMessage(
        'Please fill at least one field (Eco-Vision upload, Strategies, Measures, or Supporting Documents) before saving.'
      )
    ).toBe(PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE);
  });
});
