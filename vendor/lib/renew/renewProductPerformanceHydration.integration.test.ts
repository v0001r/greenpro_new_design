import { describe, expect, it } from 'vitest';
import {
  buildProductPerformanceHydrationPayload,
  type RenewDetailsShape,
} from './renewDetailsExtract';
import {
  extractRenewProductPerformanceTestReports,
  hydrateRenewProductPerformanceTableRows,
  parseRenewProductPerformanceApiPayload,
} from './renewProductPerformancePayload';

/** Mirrors RenewProductPerformanceTab hydrate logic. */
function simulateTabHydrate(input: {
  urnDetails: RenewDetailsShape | null;
  sectionGetResponse: unknown;
}): { rows: Array<{ productName: string; testReportFileName: string }>; source: string } {
  const detailsPayload = buildProductPerformanceHydrationPayload(input.urnDetails);
  if (detailsPayload) {
    const fromDetails = hydrateRenewProductPerformanceTableRows(detailsPayload);
    if (fromDetails.length > 0) {
      return {
        rows: fromDetails.map((r) => ({
          productName: r.productName,
          testReportFileName: r.testReportFileName,
        })),
        source: 'renew/details',
      };
    }
  }

  const sectionPayload = parseRenewProductPerformanceApiPayload(input.sectionGetResponse);
  const fromSection = hydrateRenewProductPerformanceTableRows(sectionPayload);
  if (fromSection.length > 0) {
    return {
      rows: fromSection.map((r) => ({
        productName: r.productName,
        testReportFileName: r.testReportFileName,
      })),
      source: 'process-product-performance GET',
    };
  }

  return { rows: [], source: 'none (empty table)' };
}

function unwrapRenewDetailsLikeApi(response: Record<string, unknown>): RenewDetailsShape {
  const data = response.data ?? response.product_details_list;
  const items = Array.isArray(data)
    ? (data as Array<Record<string, unknown>>)
    : data && typeof data === 'object'
      ? [data as Record<string, unknown>]
      : [];
  return { items, rawRoot: response };
}

describe('renew product performance hydration (integration)', () => {
  it('PASS: renew details with product_performance.testReports (target backend shape)', () => {
    const urnDetails = unwrapRenewDetailsLikeApi({
      success: true,
      data: [
        {
          product_details: { eoiNo: 'GPPMI003026', productName: 'Saved Product' },
          product_performance: {
            testReports: [{ productName: 'kkjjdsdjksd', testReportFileName: '' }],
          },
        },
      ],
      renewContext: { renewalCycleId: '6a1edd713ec5008b997aca94' },
    });

    const result = simulateTabHydrate({ urnDetails, sectionGetResponse: {} });
    expect(result.source).toBe('renew/details');
    expect(result.rows).toEqual([{ productName: 'kkjjdsdjksd', testReportFileName: '' }]);
  });

  it('PASS: renew details with flat product_performance_test_reports only', () => {
    const urnDetails = unwrapRenewDetailsLikeApi({
      success: true,
      data: [
        {
          product_performance: { testReports: [] },
          product_performance_test_reports: [
            { product_name: 'From DB child table', test_report_file_name: 'report.pdf' },
          ],
        },
      ],
    });

    const result = simulateTabHydrate({ urnDetails, sectionGetResponse: {} });
    expect(result.source).toBe('renew/details');
    expect(result.rows[0].productName).toBe('From DB child table');
  });

  it('PASS: section GET with root testReports', () => {
    const result = simulateTabHydrate({
      urnDetails: null,
      sectionGetResponse: {
        success: true,
        data: {
          testReports: [
            { productName: 'Test Product 2', testReportFileName: '1779257906770_report', eoiNo: 'GPPMI003030' },
          ],
        },
      },
    });
    expect(result.source).toBe('process-product-performance GET');
    expect(result.rows).toHaveLength(1);
  });

  it('PASS: section GET with rows[].testReports nested', () => {
    const result = simulateTabHydrate({
      urnDetails: null,
      sectionGetResponse: {
        success: true,
        data: {
          rows: [
            {
              processRenewProductPerformanceId: 2,
              productName: 'Test Product 2',
              eoiNo: 'GPPMI003030',
              testReports: [
                { productName: 'Test Product 2', testReportFileName: '1779257906770_report' },
              ],
            },
          ],
        },
      },
    });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].testReportFileName).toBe('1779257906770_report');
  });

  it('FAIL (backend bug): section GET returns rows[] product stubs only — current broken API', () => {
    const brokenResponse = {
      success: true,
      data: {
        rows: [
          {
            processRenewProductPerformanceId: 1,
            urnNo: 'URN-20260528142848',
            eoiNo: 'GPPMI003030',
            productName: 'Naveen QA',
            testReportFiles: 0,
          },
          {
            processRenewProductPerformanceId: 2,
            eoiNo: 'GPPMI003026',
            productName: 'Test Product 2',
            testReportFiles: 0,
          },
        ],
      },
    };

    const parsed = parseRenewProductPerformanceApiPayload(brokenResponse);
    expect(extractRenewProductPerformanceTestReports(parsed)).toEqual([]);

    const result = simulateTabHydrate({ urnDetails: null, sectionGetResponse: brokenResponse });
    expect(result.rows).toEqual([]);
    expect(result.source).toBe('none (empty table)');
  });

  it('FAIL (backend bug): renew details data[] without performance fields', () => {
    const urnDetails = unwrapRenewDetailsLikeApi({
      success: true,
      data: [
        {
          product_details: { eoiNo: 'GPPMI003026', productName: 'Test Product 2' },
          category: { categoryName: 'Solar' },
        },
      ],
    });

    const result = simulateTabHydrate({
      urnDetails,
      sectionGetResponse: { success: true, data: { rows: [{ productName: 'Test Product 2' }] } },
    });
    expect(result.rows).toEqual([]);
  });

  it('PASS: section GET returns data[] Mongo performance document (matches DB screenshot)', () => {
    const result = simulateTabHydrate({
      urnDetails: null,
      sectionGetResponse: {
        success: true,
        data: [
          {
            processRenewProductPerformanceId: 3,
            urnNo: 'URN-20260528142848',
            productName: 'skjsdkjssd',
            testReportFiles: 0,
            testReports: [{ productName: 'skjsdkjssd', testReportFileName: '', eoiNo: 'GPPMI003026' }],
          },
        ],
      },
    });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].productName).toBe('skjsdkjssd');
  });

  it('does not duplicate when renew details repeats testReports on item and rawRoot', () => {
    const savedRow = { productName: 'skjsdkjssd', testReportFileName: '', eoiNo: 'GPPMI003026' };
    const urnDetails = unwrapRenewDetailsLikeApi({
      success: true,
      data: [
        {
          product_performance: {
            processRenewProductPerformanceId: 3,
            productName: 'skjsdkjssd',
            testReports: [savedRow],
          },
        },
      ],
      product_performance: {
        productName: 'skjsdkjssd',
        testReports: [savedRow],
      },
      testReports: [savedRow],
    });

    const result = simulateTabHydrate({ urnDetails, sectionGetResponse: {} });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].productName).toBe('skjsdkjssd');
  });
});
