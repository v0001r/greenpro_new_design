import { describe, expect, it } from 'vitest';
import {
  isOzoneGwpSupportingDoc,
  ozoneGwpDocumentLink,
  ozoneGwpDocumentListFromUrn,
  ozoneGwpDocumentOriginalName,
  ozoneGwpSupportingDocsFromUrn,
} from './rawMaterialsOzoneGwpSubmit';

describe('ozoneGwpDocumentListFromUrn', () => {
  it('normalizes a single document object from GET', () => {
    expect(
      ozoneGwpDocumentListFromUrn({
        raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents: {
          documentOriginalName: 'ozone-report.pdf',
        },
      })
    ).toHaveLength(1);
  });

  it('reads alternate document key', () => {
    expect(
      ozoneGwpDocumentListFromUrn({
        raw_materials_elimination_of_ozone_depleting_and_global_warming_substances_documents: [
          { documentOriginalName: 'alt-key.pdf' },
        ],
      })
    ).toHaveLength(1);
  });
});

describe('ozoneGwpSupportingDocsFromUrn', () => {
  it('includes docs without subsection and supporting_documents only', () => {
    const docs = ozoneGwpSupportingDocsFromUrn({
      raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents: [
        { documentOriginalName: 'keep-no-sub.pdf' },
        { documentOriginalName: 'keep-supporting.pdf', documentFormSubsection: 'supporting_documents' },
        { documentOriginalName: 'skip-other.pdf', documentFormSubsection: 'other_slot' },
      ],
    });
    expect(docs.map((doc) => ozoneGwpDocumentOriginalName(doc))).toEqual([
      'keep-no-sub.pdf',
      'keep-supporting.pdf',
    ]);
  });
});

describe('isOzoneGwpSupportingDoc', () => {
  it('accepts missing subsection', () => {
    expect(isOzoneGwpSupportingDoc({ documentOriginalName: 'x.pdf' })).toBe(true);
  });
});

describe('ozoneGwpDocumentLink', () => {
  it('reads documentLink and document_url', () => {
    expect(ozoneGwpDocumentLink({ documentLink: 'uploads/a.pdf' })).toBe('uploads/a.pdf');
    expect(ozoneGwpDocumentLink({ document_url: 'uploads/b.pdf' })).toBe('uploads/b.pdf');
  });
});
