import { describe, expect, it } from 'vitest';
import {
  getProductPerformanceTestReportsLiveValidation,
  getProductPerformanceTestReportFilesValidationError,
  getProductPerformanceTestReportsValidationError,
  normalizeProductPerformanceTestReportsForSubmit,
  testReportRowDedupeKey,
  validateProductPerformanceForm,
} from './productPerformanceValidation';

describe('productPerformanceValidation — live', () => {
  it('returns per-field errors for partial test report row', () => {
    const live = getProductPerformanceTestReportsLiveValidation([
      { productName: 'Product A', testReportFileName: '' },
    ]);
    expect(live.rowErrors[0]?.testReportFileName).toMatch(/required/i);
    expect(live.tableError).toBeTruthy();
  });
});

describe('productPerformanceValidation — test report rows', () => {
  it('requires both fields and min length', () => {
    expect(
      getProductPerformanceTestReportsValidationError([
        { productName: 'ab', testReportFileName: 'report-one.pdf' },
      ])
    ).toMatch(/at least 3/i);
    expect(
      getProductPerformanceTestReportsValidationError([
        { productName: 'Product A', testReportFileName: '' },
      ])
    ).toMatch(/required/i);
    expect(
      getProductPerformanceTestReportsValidationError([
        { productName: 'Product A', testReportFileName: 'report-one' },
      ])
    ).toBeNull();
  });

  it('rejects duplicate rows by dedupe key', () => {
    expect(
      getProductPerformanceTestReportsValidationError([
        { productName: 'Prod', testReportFileName: 'report.pdf' },
        { productName: 'prod', testReportFileName: 'report.PDF' },
      ])
    ).toMatch(/duplicate/i);
    expect(testReportRowDedupeKey('Prod', 'report.pdf')).toBe(
      testReportRowDedupeKey('prod', 'report.PDF')
    );
  });

  it('normalizes on submit', () => {
    expect(
      normalizeProductPerformanceTestReportsForSubmit([
        { productName: '  P1 ', testReportFileName: ' r1 ' },
        { productName: '', testReportFileName: '' },
      ])
    ).toEqual([{ productName: 'P1', testReportFileName: 'r1' }]);
  });
});

describe('productPerformanceValidation — files', () => {
  it('allows pdf and rejects png', () => {
    const pdf = new File(['x'], 't.pdf', { type: 'application/pdf' });
    const png = new File(['x'], 't.png', { type: 'image/png' });
    expect(getProductPerformanceTestReportFilesValidationError([pdf])).toBeNull();
    expect(getProductPerformanceTestReportFilesValidationError([png])).toMatch(/PDF/i);
  });
});

describe('validateProductPerformanceForm', () => {
  it('returns first error', () => {
    expect(
      validateProductPerformanceForm({
        testReportRows: [{ productName: 'x', testReportFileName: 'y' }],
        testReportFiles: [],
      })
    ).toMatch(/at least 3/i);
  });
});
