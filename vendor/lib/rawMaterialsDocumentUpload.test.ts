import { describe, expect, it } from 'vitest';
import {
  appendUniqueSupportingFiles,
  filterNewRawMaterialsSupportingFiles,
  mergeRawMaterialsSupportingDocsAfterUpload,
  rawMaterialsSupportingDocsFromUrn,
} from './rawMaterialsDocumentUpload';

describe('rawMaterialsDocumentUpload', () => {
  it('reads supporting_documents rows from urn payload', () => {
    const docs = rawMaterialsSupportingDocsFromUrn(
      {
        raw_materials_regional_materials_documents: [
          { documentOriginalName: 'a.pdf', documentFormSubsection: 'supporting_documents' },
          { documentOriginalName: 'skip.pdf', documentFormSubsection: 'other' },
          { documentOriginalName: 'legacy.pdf' },
        ],
      },
      'raw_materials_regional_materials_documents',
    );
    expect(docs).toHaveLength(2);
    expect(docs.map((d) => d.documentOriginalName)).toEqual(['a.pdf', 'legacy.pdf']);
  });

  it('filters out files already saved on the server', () => {
    const existing = [{ documentOriginalName: 'saved.pdf' }];
    const files = [
      new File(['a'], 'saved.pdf', { type: 'application/pdf' }),
      new File(['b'], 'new.pdf', { type: 'application/pdf' }),
    ];
    expect(filterNewRawMaterialsSupportingFiles(files, existing)).toHaveLength(1);
    expect(filterNewRawMaterialsSupportingFiles(files, existing)[0].name).toBe('new.pdf');
  });

  it('appendUniqueSupportingFiles keeps prior picks when adding more', () => {
    const first = new File(['a'], 'one.pdf', { type: 'application/pdf' });
    const second = new File(['b'], 'two.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const third = new File(['c'], 'one.pdf', { type: 'application/pdf' });

    expect(appendUniqueSupportingFiles([], [first])).toHaveLength(1);
    expect(appendUniqueSupportingFiles([first], [second]).map((f) => f.name)).toEqual([
      'one.pdf',
      'two.xlsx',
    ]);
    expect(appendUniqueSupportingFiles([first], [third])).toHaveLength(1);
  });

  it('merges optimistic docs when GET returns fewer rows than uploaded', () => {
    const merged = mergeRawMaterialsSupportingDocsAfterUpload(
      { urnNo: 'URN-1', raw_materials_regional_materials_documents: [] },
      'raw_materials_regional_materials_documents',
      { raw_materials_regional_materials_documents: [] },
      [
        new File(['a'], 'one.pdf', { type: 'application/pdf' }),
        new File(['b'], 'two.pdf', { type: 'application/pdf' }),
      ],
    );
    const docs = merged.raw_materials_regional_materials_documents as Array<{ documentOriginalName: string }>;
    expect(docs).toHaveLength(2);
    expect(docs.map((d) => d.documentOriginalName)).toEqual(['one.pdf', 'two.pdf']);
  });
});
