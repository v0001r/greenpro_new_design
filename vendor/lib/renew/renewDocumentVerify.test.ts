import { describe, expect, it, vi } from 'vitest';

import {
  verifyRenewProductPerformanceDocumentStillPresent,
  verifyRenewSectionDocumentStillPresent,
} from '@/lib/renew/renewDocumentVerify';

describe('verifyRenewSectionDocumentStillPresent', () => {
  it('returns true when the document is still in the section', async () => {
    const stillPresent = await verifyRenewSectionDocumentStillPresent(
      async () => [{ productDocumentId: 42 }],
      42
    );
    expect(stillPresent).toBe(true);
  });

  it('returns false when the document was removed', async () => {
    const stillPresent = await verifyRenewSectionDocumentStillPresent(
      async () => [{ productDocumentId: 99 }],
      42
    );
    expect(stillPresent).toBe(false);
  });

  it('returns false when the section fetch fails', async () => {
    const stillPresent = await verifyRenewSectionDocumentStillPresent(
      async () => {
        throw new Error('network');
      },
      42
    );
    expect(stillPresent).toBe(false);
  });
});

describe('verifyRenewProductPerformanceDocumentStillPresent', () => {
  it('returns true when the id is still listed on the section', async () => {
    const fetchSection = vi.fn(async () => ({ rows: [] }));
    const extract = vi.fn(() => [10, 20]);

    const stillPresent = await verifyRenewProductPerformanceDocumentStillPresent(
      fetchSection,
      extract,
      20
    );

    expect(stillPresent).toBe(true);
    expect(fetchSection).toHaveBeenCalledOnce();
    expect(extract).toHaveBeenCalledOnce();
  });

  it('returns false when fetch fails', async () => {
    const stillPresent = await verifyRenewProductPerformanceDocumentStillPresent(
      async () => {
        throw new Error('forbidden');
      },
      () => [1],
      1
    );
    expect(stillPresent).toBe(false);
  });
});
