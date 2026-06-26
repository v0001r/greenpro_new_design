import { describe, expect, it } from 'vitest';
import {
  extractRenewProductPerformanceTestReports,
  hydrateRenewProductPerformanceTableRows,
  parseRenewProductPerformanceApiPayload,
} from './renewProductPerformancePayload';

describe('renewProductPerformancePayload', () => {
  it('parseRenewProductPerformanceApiPayload unwraps data envelope', () => {
    const payload = parseRenewProductPerformanceApiPayload({
      success: true,
      data: {
        product_performance: {
          testReports: [{ productName: 'P1', testReportFileName: 'r1.pdf' }],
        },
      },
    });
    expect(extractRenewProductPerformanceTestReports(payload)).toEqual([
      { productName: 'P1', testReportFileName: 'r1.pdf', eoiNo: undefined },
    ]);
  });

  it('extractRenewProductPerformanceTestReports reads top-level testReports', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        testReports: [{ product_name: 'A', test_report_file_name: 'b.pdf' }],
      })
    ).toEqual([{ productName: 'A', testReportFileName: 'b.pdf', eoiNo: undefined }]);
  });

  it('does not treat bare rows[] product stubs as saved testReports', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        rows: [
          { eoiNo: 'E1', productName: 'Naveen QA', testReportFiles: 0 },
          { eoiNo: 'E2', productName: 'Test Product 2', testReportFiles: 0 },
        ],
      })
    ).toEqual([]);
  });

  it('prefers root testReports over rows[] stubs', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        testReports: [{ productName: 'kkjjdsdjksd', testReportFileName: '' }],
        rows: [
          { productName: 'Naveen QA' },
          { productName: 'Test Product 2' },
        ],
      })
    ).toEqual([{ productName: 'kkjjdsdjksd', testReportFileName: '', eoiNo: undefined }]);
  });

  it('hydrateRenewProductPerformanceTableRows uses API testReports only', () => {
    const rows = hydrateRenewProductPerformanceTableRows({
      testReports: [{ productName: 'Saved only', testReportFileName: 'a.pdf' }],
      rows: [{ productName: 'Quick view extra' }],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].productName).toBe('Saved only');
  });

  it('hydrateRenewProductPerformanceTableRows returns empty when only product stubs', () => {
    expect(
      hydrateRenewProductPerformanceTableRows({
        rows: [{ productName: 'Naveen QA' }, { productName: 'Test Product 2' }],
      })
    ).toEqual([]);
  });

  it('does not treat bare product_performance[] stubs as saved testReports', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        product_performance: [
          { productName: 'Naveen QA' },
          { productName: 'Test Product 2' },
        ],
      })
    ).toEqual([]);
  });

  it('reads nested testReports from product_performance[] rows', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        product_performance: [
          {
            productName: 'P1',
            testReports: [{ productName: 'Saved', testReportFileName: 'x.pdf' }],
          },
        ],
      })
    ).toEqual([{ productName: 'Saved', testReportFileName: 'x.pdf', eoiNo: undefined }]);
  });

  it('falls through empty testReports to product_performance_test_reports', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        product_performance: { testReports: [] },
        product_performance_test_reports: [
          { product_name: 'From DB table', test_report_file_name: 'report.pdf' },
        ],
      })
    ).toEqual([
      { productName: 'From DB table', testReportFileName: 'report.pdf', eoiNo: undefined },
    ]);
  });

  it('parseRenewProductPerformanceApiPayload unwraps data[] Mongo performance document', () => {
    const payload = parseRenewProductPerformanceApiPayload({
      success: true,
      data: [
        {
          processRenewProductPerformanceId: 3,
          urnNo: 'URN-20260528142848',
          productName: 'skjsdkjssd',
          testReportFiles: 0,
          testReports: [
            { productName: 'skjsdkjssd', testReportFileName: '', eoiNo: 'GPPMI003026' },
          ],
        },
      ],
    });
    expect(extractRenewProductPerformanceTestReports(payload)).toEqual([
      { productName: 'skjsdkjssd', testReportFileName: '', eoiNo: 'GPPMI003026' },
    ]);
  });

  it('does not duplicate root productName when testReports[] is present', () => {
    expect(
      extractRenewProductPerformanceTestReports({
        testReports: [
          { productName: 'skjsdkjssd', testReportFileName: '' },
          { productName: 'skjsdkjssd', testReportFileName: '' },
        ],
        rows: [
          {
            processRenewProductPerformanceId: 3,
            productName: 'skjsdkjssd',
            testReports: [{ productName: 'skjsdkjssd', testReportFileName: '' }],
          },
        ],
      })
    ).toEqual([{ productName: 'skjsdkjssd', testReportFileName: '', eoiNo: undefined }]);
  });
});
