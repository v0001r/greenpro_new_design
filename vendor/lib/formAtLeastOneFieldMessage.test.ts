import { describe, expect, it } from 'vitest';
import {
  FORM_AT_LEAST_ONE_FIELD_MESSAGE,
  isVendorEmptyFormApiMessage,
  normalizeVendorEmptyFormApiMessage,
} from './formAtLeastOneFieldMessage';

describe('isVendorEmptyFormApiMessage', () => {
  it('matches true empty-form API text', () => {
    expect(isVendorEmptyFormApiMessage('Please fill at least one field before saving')).toBe(true);
  });

  it('does not match partial measures column errors', () => {
    expect(isVendorEmptyFormApiMessage('Measures implemented is required for row 1')).toBe(false);
    expect(isVendorEmptyFormApiMessage('Both measures and benefits are required')).toBe(false);
  });
});

describe('normalizeVendorEmptyFormApiMessage', () => {
  it('maps only empty-form messages', () => {
    expect(
      normalizeVendorEmptyFormApiMessage('fill in at least one field in the form', 'fallback')
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
    expect(
      normalizeVendorEmptyFormApiMessage('Measures row 1: benefitsAchieved is required', 'fallback')
    ).toBe('Measures row 1: benefitsAchieved is required');
  });

  it('maps legacy hazardous empty-save message', () => {
    expect(
      normalizeVendorEmptyFormApiMessage(
        'Nothing was saved for hazardous substances. Add test details, a product row, or upload a file.',
        'fallback'
      )
    ).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });
});
