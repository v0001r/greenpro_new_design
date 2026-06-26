import { describe, expect, it } from 'vitest';
import {
  hasAnyProductPerformanceFormFieldFilled,
  normalizeProductPerformanceApiErrorMessage,
  PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE,
} from './productPerformanceFormFilled';

describe('productPerformanceFormFilled', () => {
  it('counts saved performance documents as a filled field', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: 'Widget', testReportFileName: '' }],
        performanceTestReportFiles: [],
        defaultProductName: 'Widget',
        urnData: {
          product_performance_documents: [
            { documentForm: 'product_performance', documentFormSubsection: 'products_test_report' },
          ],
        },
      })
    ).toBe(true);
  });

  it('counts test report file name only (second column) as filled', () => {
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [{ productName: 'Widget', testReportFileName: 'lab-2024.pdf' }],
        performanceTestReportFiles: [],
        defaultProductName: 'Widget',
      })
    ).toBe(true);
  });

  it('counts pending file upload as a filled field', () => {
    const file = new File(['x'], 'report.pdf', { type: 'application/pdf' });
    expect(
      hasAnyProductPerformanceFormFieldFilled({
        testReportRows: [],
        performanceTestReportFiles: [file],
      })
    ).toBe(true);
  });

  it('normalizes long API empty-form messages', () => {
    expect(
      normalizeProductPerformanceApiErrorMessage(
        'Please fill at least one field (test report row or file upload) before saving.'
      )
    ).toBe(PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE);
  });
});
