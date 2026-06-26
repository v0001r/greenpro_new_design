import { describe, expect, it } from 'vitest';
import {
  buildProductPerformanceSubmitPayload,
  normalizeProductPerformanceTableRowsForSubmit,
} from './productPerformanceSubmit';

describe('buildProductPerformanceSubmitPayload', () => {
  it('does not inject fallback product name when user cleared the field', () => {
    const { testReports } = buildProductPerformanceSubmitPayload(
      [{ productName: '', testReportFileName: 'sfsdf' }],
      []
    );
    expect(testReports).toEqual([{ productName: '', testReportFileName: 'sfsdf' }]);
  });

  it('keeps user-entered product name', () => {
    const { testReports } = buildProductPerformanceSubmitPayload(
      [{ productName: 'Custom', testReportFileName: 'report.pdf' }],
      []
    );
    expect(testReports[0].productName).toBe('Custom');
  });

  it('does not add rows from file names alone in submit payload', () => {
    const { testReports, files } = buildProductPerformanceSubmitPayload(
      [{ productName: '', testReportFileName: '' }],
      [new File(['x'], 'products_export (1).xlsx', { type: 'application/vnd.ms-excel' })]
    );
    expect(testReports).toEqual([]);
    expect(files).toHaveLength(1);
  });

  it('renew submit uses table rows only — one filled row yields one testReports item', () => {
    const { testReports } = buildProductPerformanceSubmitPayload(
      [
        { productName: 'sdssfsdf', testReportFileName: '' },
        { productName: '', testReportFileName: '' },
      ],
      []
    );
    expect(testReports).toEqual([{ productName: 'sdssfsdf', testReportFileName: '' }]);
  });
});

describe('normalizeProductPerformanceTableRowsForSubmit', () => {
  it('preserves file name only row without inventing product name', () => {
    expect(
      normalizeProductPerformanceTableRowsForSubmit([
        { productName: '', testReportFileName: 'products_export (1)' },
      ])
    ).toEqual([{ productName: '', testReportFileName: 'products_export (1)' }]);
  });
});
