import { describe, expect, it } from 'vitest';
import {
  getProductDesignMeasuresLiveValidation,
  getProductDesignMeasuresValidationError,
  getProductDesignStrategiesLiveError,
  getProductDesignStrategiesValidationError,
  getProductDesignSupportingFilesValidationError,
  normalizeProductDesignMeasuresForSubmit,
  normalizeProductDesignStrategiesForSubmit,
  sanitizeProductDesignStrategiesInput,
  validateProductDesignForm,
  validateProductDesignFormOnSubmit,
} from './productDesignValidation';

describe('productDesignValidation — live', () => {
  it('returns per-field errors for partial measure row', () => {
    const live = getProductDesignMeasuresLiveValidation([
      { measuresImplemented: 'valid measure', benefitsAchieved: '' },
    ]);
    expect(live.rowErrors[0]?.benefitsAchieved).toMatch(/required/i);
    expect(live.tableError).toBeTruthy();
  });

  it('hides strategies required until showWhenEmpty', () => {
    expect(getProductDesignStrategiesLiveError('', false)).toBeNull();
    expect(getProductDesignStrategiesLiveError('', true)).toMatch(/required/i);
  });
});

describe('productDesignValidation — strategies', () => {
  it('requires min length and blocks html', () => {
    expect(getProductDesignStrategiesValidationError('short')).toMatch(/at least 10/i);
    expect(getProductDesignStrategiesValidationError('<b>bold</b> strategy here')).toMatch(
      /HTML/i
    );
    expect(
      getProductDesignStrategiesValidationError('Valid strategy with enough text for submit.')
    ).toBeNull();
  });

  it('sanitizes and trims extra spaces', () => {
    expect(
      normalizeProductDesignStrategiesForSubmit('  hello   world   with   enough   length  ')
    ).toBe('hello world with enough length');
    expect(sanitizeProductDesignStrategiesInput('a  b')).toBe('a b');
  });
});

describe('productDesignValidation — measures', () => {
  it('requires both columns and min length', () => {
    expect(
      getProductDesignMeasuresValidationError([
        { measuresImplemented: 'ab', benefitsAchieved: 'benefit ok here' },
      ])
    ).toMatch(/at least 3/i);
    expect(
      getProductDesignMeasuresValidationError([
        { measuresImplemented: 'only measures', benefitsAchieved: '' },
      ])
    ).toMatch(/required/i);
    expect(
      getProductDesignMeasuresValidationError([
        { measuresImplemented: 'measure one', benefitsAchieved: 'benefit one' },
      ])
    ).toBeNull();
  });

  it('rejects duplicate rows', () => {
    expect(
      getProductDesignMeasuresValidationError([
        { measuresImplemented: 'same meas', benefitsAchieved: 'same ben' },
        { measuresImplemented: 'same meas', benefitsAchieved: 'same ben' },
      ])
    ).toMatch(/duplicate/i);
  });

  it('normalizes and dedupes on submit helper', () => {
    expect(
      normalizeProductDesignMeasuresForSubmit([
        { measuresImplemented: '  m1 ', benefitsAchieved: ' b1 ' },
        { measuresImplemented: 'm1', benefitsAchieved: 'b1' },
        { measuresImplemented: '', benefitsAchieved: '' },
      ])
    ).toEqual([{ measuresImplemented: 'm1', benefitsAchieved: 'b1' }]);
  });
});

describe('productDesignValidation — supporting files', () => {
  const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
  const xlsx = new File(['x'], 'a.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const doc = new File(['x'], 'a.docx', {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  it('allows pdf and excel and rejects docx', () => {
    expect(getProductDesignSupportingFilesValidationError([pdf])).toBeNull();
    expect(getProductDesignSupportingFilesValidationError([xlsx])).toBeNull();
    expect(getProductDesignSupportingFilesValidationError([doc])).toMatch(/PDF and Excel/i);
  });
});

describe('validateProductDesignForm', () => {
  it('returns first failing field', () => {
    expect(
      validateProductDesignForm({
        strategiesText: 'too short',
        measuresAndBenefits: [{ measuresImplemented: 'ok meas', benefitsAchieved: 'ok ben' }],
        supportingFiles: [],
      })
    ).toMatch(/Strategies/i);
  });
});

describe('validateProductDesignFormOnSubmit', () => {
  it('allows empty strategies when measures are valid', () => {
    expect(
      validateProductDesignFormOnSubmit({
        strategiesText: '',
        measuresAndBenefits: [{ measuresImplemented: 'ok meas', benefitsAchieved: 'ok ben' }],
        supportingFiles: [],
      })
    ).toBeNull();
  });

  it('validates non-empty strategies on submit', () => {
    expect(
      validateProductDesignFormOnSubmit({
        strategiesText: 'too short',
        measuresAndBenefits: [{ measuresImplemented: 'ok meas', benefitsAchieved: 'ok ben' }],
        supportingFiles: [],
      })
    ).toMatch(/Strategies/i);
  });
});
