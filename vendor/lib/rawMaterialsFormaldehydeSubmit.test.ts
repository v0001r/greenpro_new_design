import { describe, expect, it } from 'vitest';
import {
  formaldehydeDocumentListFromUrn,
  formaldehydeProductRowsForFormRestore,
  formaldehydeProductRowsFromUrn,
  formaldehydeTestReportDocsFromUrn,
} from './rawMaterialsFormaldehydeSubmit';
import { mergeOrphanHalfProductRows } from './rawMaterialsHazardousSubmit';

describe('mergeOrphanHalfProductRows', () => {
  it('merges name-only then report-only into one row', () => {
    expect(
      mergeOrphanHalfProductRows([
        { productName: 'dfxcvc', testReportReference: '' },
        { productName: '', testReportReference: 'dfsdfsd' },
      ])
    ).toEqual([{ productName: 'dfxcvc', testReportReference: 'dfsdfsd' }]);
  });
});

describe('formaldehydeProductRowsFromUrn', () => {
  it('merges split API records on hydrate', () => {
    expect(
      formaldehydeProductRowsFromUrn({
        raw_materials_elimination_of_formaldehyde: [
          { productsName: 'dfxcvc', productsTestReport: '' },
          { productsName: '', productsTestReport: 'dfsdfsd' },
        ],
      })
    ).toEqual([{ productName: 'dfxcvc', testReportReference: 'dfsdfsd' }]);
  });
});

describe('formaldehydeProductRowsForFormRestore', () => {
  it('prefers saved table snapshot over API', () => {
    expect(
      formaldehydeProductRowsForFormRestore(
        {
          raw_materials_elimination_of_formaldehyde: [
            { productsName: 'old', productsTestReport: 'split-a' },
            { productsName: '', productsTestReport: 'split-b' },
          ],
        },
        JSON.stringify([{ productName: 'Saved', testReportReference: 'report-1' }])
      )
    ).toEqual([{ productName: 'Saved', testReportReference: 'report-1' }]);
  });
});

describe('formaldehydeTestReportDocsFromUrn', () => {
  it('normalizes a single document object from GET', () => {
    expect(
      formaldehydeTestReportDocsFromUrn({
        raw_materials_elimination_of_formaldehyde_documents: {
          documentOriginalName: 'formaldehyde-report.pdf',
          documentFormSubsection: 'products_test_report',
        },
      })
    ).toHaveLength(1);
  });

  it('ignores invalid entries and unrelated subsections', () => {
    expect(
      formaldehydeDocumentListFromUrn({
        raw_materials_formaldehyde_elimination_documents: [
          null,
          { documentOriginalName: 'keep.pdf' },
          { documentOriginalName: 'skip.pdf', documentFormSubsection: 'other_slot' },
        ],
      }).map((doc) => String(doc.documentOriginalName))
    ).toEqual(['keep.pdf', 'skip.pdf']);
    expect(
      formaldehydeTestReportDocsFromUrn({
        raw_materials_formaldehyde_elimination_documents: [
          { documentOriginalName: 'keep.pdf' },
          { documentOriginalName: 'skip.pdf', documentFormSubsection: 'other_slot' },
        ],
      })
    ).toHaveLength(1);
  });
});
