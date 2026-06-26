import { describe, expect, it } from 'vitest';

import { filterRenewVisibleDocuments } from '@/lib/renew/renewDocumentKeepList';

describe('filterRenewVisibleDocuments', () => {
  const docs = [
    { productDocumentId: 1, name: 'a.pdf' },
    { productDocumentId: 2, name: 'b.pdf' },
  ];

  it('shows all docs while keep list is not initialized', () => {
    expect(filterRenewVisibleDocuments(docs, null)).toEqual(docs);
  });

  it('hides every doc when keep list is empty', () => {
    expect(filterRenewVisibleDocuments(docs, [])).toEqual([]);
  });

  it('keeps only listed document ids', () => {
    expect(filterRenewVisibleDocuments(docs, [2])).toEqual([docs[1]]);
  });
});
