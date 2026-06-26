import { describe, expect, it } from 'vitest';
import {
  buildHazardousProductRowsForSubmit,
  extractHazardousDetailsFromUrn,
  hasHazardousSubstancesActionableSubmit,
  hazardousProductRowsForFormRestore,
  hazardousProductRowsFromUrnForDisplay,
  hazardousRowsFromFormTable,
  hazardousTestReportDocsFromUrn,
  isFileOnlyStubHazardousProductRow,
  isRawMaterialsHazardousTestReportDoc,
} from './rawMaterialsHazardousSubmit';

describe('hazardousRowsFromFormTable', () => {
  it('keeps partial rows', () => {
    expect(
      hazardousRowsFromFormTable([{ productName: 'A', testReportReference: '' }])
    ).toEqual([{ productName: 'A', testReportReference: '' }]);
  });
});

describe('extractHazardousDetailsFromUrn', () => {
  it('reads details from array response', () => {
    expect(
      extractHazardousDetailsFromUrn({
        raw_materials_hazardous: [{ details: 'asdasdasd' }],
      })
    ).toBe('asdasdasd');
  });

  it('reads details from object response', () => {
    expect(
      extractHazardousDetailsFromUrn({
        raw_materials_hazardous: { details: 'saved' },
      })
    ).toBe('saved');
  });
});

describe('hasHazardousSubstancesActionableSubmit', () => {
  it('returns false for completely empty step', () => {
    expect(
      hasHazardousSubstancesActionableSubmit({
        hazardousDetails: '',
        hazardousRows: [{ productName: '', testReportReference: '' }],
        stepUploadFiles: [],
      })
    ).toBe(false);
  });

  it('returns true when details text is filled', () => {
    expect(
      hasHazardousSubstancesActionableSubmit({
        hazardousDetails: 'Test carried out',
        hazardousRows: [{ productName: '', testReportReference: '' }],
        stepUploadFiles: [],
      })
    ).toBe(true);
  });
});

describe('hazardousProductRowsForFormRestore', () => {
  it('hydrates product rows from API even when hazardous details exist', () => {
    expect(
      hazardousProductRowsForFormRestore(
        {
          raw_materials_hazardous: { details: 'sfsdfsdf' },
          raw_materials_hazardous_products: [
            { productsName: 'food product kjkkjk', productsTestReport: 'uncertified-products-test-cases' },
            { productsName: 'Item B', productsTestReport: 'report-b' },
          ],
        },
        'Widget'
      )
    ).toEqual([
      { productName: 'food product kjkkjk', testReportReference: 'uncertified-products-test-cases' },
      { productName: 'Item B', testReportReference: 'report-b' },
    ]);
  });

  it('returns one empty row when API has no displayable products', () => {
    expect(
      hazardousProductRowsForFormRestore(
        {
          raw_materials_hazardous: { details: 'test only' },
          raw_materials_hazardous_products: [],
        },
        'Widget'
      )
    ).toEqual([{ productName: '', testReportReference: '' }]);
  });

  it('merges adjacent name-only and report-only API rows for display', () => {
    expect(
      hazardousProductRowsForFormRestore(
        {
          raw_materials_hazardous_products: [
            { productsName: 'Alpha', productsTestReport: '' },
            { productsName: '', productsTestReport: 'alpha-report' },
          ],
        },
        'Widget'
      )
    ).toEqual([{ productName: 'Alpha', testReportReference: 'alpha-report' }]);
  });
});

describe('hazardousProductRowsFromUrnForDisplay', () => {
  it('shows report-only API rows when no documents are uploaded', () => {
    expect(
      hazardousProductRowsFromUrnForDisplay(
        {
          raw_materials_hazardous_products: [
            { productsName: '', productsTestReport: 'asdsofsd' },
            { productsName: '', productsTestReport: 'report-b' },
          ],
        },
        'Widget'
      )
    ).toEqual([
      { productName: '', testReportReference: 'asdsofsd' },
      { productName: '', testReportReference: 'report-b' },
    ]);
  });

  it('excludes file-only stub rows when document names match', () => {
    const urnData = {
      raw_materials_hazardous_products: [
        { productsName: 'Widget', productsTestReport: 'lab-report' },
      ],
      raw_materials_hazardous_products_documents: [
        { documentOriginalName: 'lab-report.pdf' },
      ],
    };
    expect(hazardousProductRowsFromUrnForDisplay(urnData, 'Widget')).toEqual([]);
  });

  it('keeps vendor-entered product rows', () => {
    const urnData = {
      raw_materials_hazardous_products: [
        { productsName: 'Item A', productsTestReport: 'TR-99' },
      ],
    };
    expect(hazardousProductRowsFromUrnForDisplay(urnData, 'Widget')).toEqual([
      { productName: 'Item A', testReportReference: 'TR-99' },
    ]);
  });
});

describe('isFileOnlyStubHazardousProductRow', () => {
  it('detects stub aligned with uploaded document stem', () => {
    expect(
      isFileOnlyStubHazardousProductRow(
        { productName: 'Widget', testReportReference: 'products_export (1)' },
        {
          raw_materials_hazardous_products_documents: [
            { documentOriginalName: 'products_export (1).xlsx' },
          ],
        },
        'Widget'
      )
    ).toBe(true);
  });
});

describe('isRawMaterialsHazardousTestReportDoc', () => {
  it('includes docs when subsection is missing', () => {
    expect(isRawMaterialsHazardousTestReportDoc({ documentOriginalName: 'report.pdf' })).toBe(true);
  });

  it('includes products_test_report subsection', () => {
    expect(
      isRawMaterialsHazardousTestReportDoc({
        documentOriginalName: 'report.pdf',
        documentFormSubsection: 'products_test_report',
      })
    ).toBe(true);
  });

  it('excludes unrelated subsections', () => {
    expect(
      isRawMaterialsHazardousTestReportDoc({
        documentOriginalName: 'report.pdf',
        documentFormSubsection: 'supporting_documents',
      })
    ).toBe(false);
  });
});

describe('hazardousTestReportDocsFromUrn', () => {
  it('returns all docs when subsection is omitted', () => {
    expect(
      hazardousTestReportDocsFromUrn({
        raw_materials_hazardous_products_documents: [
          { documentOriginalName: 'a.pdf' },
          { documentOriginalName: 'b.pdf', documentFormSubsection: 'products_test_report' },
        ],
      })
    ).toHaveLength(2);
  });
});

describe('buildHazardousProductRowsForSubmit', () => {
  it('returns stub row when only files are present', () => {
    const rows = buildHazardousProductRowsForSubmit({
      tableRows: [{ productName: '', testReportReference: '' }],
      newFiles: [{ name: 'lab-report.pdf' } as File],
      fallbackProductName: 'Widget',
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].productName).toBe('Widget');
    expect(rows[0].testReportReference).toBe('lab-report');
  });

  it('returns empty when no table data and no files', () => {
    expect(
      buildHazardousProductRowsForSubmit({
        tableRows: [{ productName: '', testReportReference: '' }],
        newFiles: [],
      })
    ).toEqual([]);
  });
});
