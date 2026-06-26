import { describe, expect, it } from 'vitest';
import {
  enrichRenewTestReportsWithEoi,
  listRenewQuickViewProducts,
  resolvePrimaryRenewEoiNo,
  resolveRenewEoiNoForProductName,
} from './renewQuickViewProducts';

describe('renewQuickViewProducts', () => {
  const quickView = {
    products: [
      { eoiNo: 'EOI-A', productName: 'Alpha' },
      { eoiNo: 'EOI-B', productName: 'Beta' },
    ],
  };

  it('lists products from quick view', () => {
    expect(listRenewQuickViewProducts(quickView)).toEqual([
      { eoiNo: 'EOI-A', productName: 'Alpha' },
      { eoiNo: 'EOI-B', productName: 'Beta' },
    ]);
  });

  it('resolvePrimaryRenewEoiNo uses first product when multiple', () => {
    expect(resolvePrimaryRenewEoiNo(quickView)).toBe('EOI-A');
  });

  it('resolveRenewEoiNoForProductName matches product name', () => {
    expect(resolveRenewEoiNoForProductName(quickView, 'Beta')).toBe('EOI-B');
  });

  it('enrichRenewTestReportsWithEoi adds eoiNo per row', () => {
    const rows = enrichRenewTestReportsWithEoi(
      [{ productName: 'Beta', testReportFileName: 'report.pdf' }],
      quickView
    );
    expect(rows[0].eoiNo).toBe('EOI-B');
  });

  it('falls back to product_details eoi', () => {
    expect(
      resolvePrimaryRenewEoiNo({
        product_details: { eoiNo: 'EOI-99', productName: 'Solo' },
      })
    ).toBe('EOI-99');
  });
});
