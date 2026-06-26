import { describe, expect, it } from 'vitest';
import {
  hasProhibitedSolventsStepActionableSubmit,
  prohibitedSolventsFormDiffersFromPersisted,
  prohibitedSolventsProductsFromFormTable,
} from './rawMaterialsProhibitedSolventsSubmit';

describe('prohibitedSolventsProductsFromFormTable', () => {
  it('keeps all filled product rows for multi-row save', () => {
    expect(
      prohibitedSolventsProductsFromFormTable([
        { productName: 'Product A', testReportReference: 'report-a.pdf' },
        { productName: 'Product B', testReportReference: 'report-b.pdf' },
        { productName: '', testReportReference: '' },
      ]),
    ).toEqual([
      { productsName: 'Product A', productsTestReport: 'report-a.pdf' },
      { productsName: 'Product B', productsTestReport: 'report-b.pdf' },
    ]);
  });
});

describe('hasProhibitedSolventsStepActionableSubmit', () => {
  it('allows save when only details textarea is filled', () => {
    expect(
      hasProhibitedSolventsStepActionableSubmit({
        details: 'NABL test summary',
        rows: [{ productName: '', testReportReference: '' }],
        uploadCount: 0,
      }),
    ).toBe(true);
  });

  it('allows save when only one product cell is filled', () => {
    expect(
      hasProhibitedSolventsStepActionableSubmit({
        details: '',
        rows: [{ productName: '44334', testReportReference: '' }],
        uploadCount: 0,
      }),
    ).toBe(true);
  });

  it('allows save when only test report name is filled', () => {
    expect(
      hasProhibitedSolventsStepActionableSubmit({
        details: '',
        rows: [{ productName: '', testReportReference: 'gfdd' }],
        uploadCount: 0,
      }),
    ).toBe(true);
  });
});

describe('prohibitedSolventsFormDiffersFromPersisted', () => {
  it('detects clearing previously saved details', () => {
    expect(
      prohibitedSolventsFormDiffersFromPersisted(
        {
          raw_materials_elimination_of_prohibited_flame_solvents: [{ details: 'eewrreeeseefgrgr' }],
        },
        '',
        [{ productName: '', testReportReference: '' }],
      ),
    ).toBe(true);
  });

  it('returns false when details match persisted data', () => {
    expect(
      prohibitedSolventsFormDiffersFromPersisted(
        {
          raw_materials_elimination_of_prohibited_flame_solvents: [{ details: 'saved text' }],
        },
        'saved text',
        [{ productName: '', testReportReference: '' }],
      ),
    ).toBe(false);
  });
});
