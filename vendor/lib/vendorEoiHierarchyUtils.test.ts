import { describe, expect, it } from 'vitest';
import type { EOIProduct } from '@/services/product.service';
import { compareEoiProductsAscending, sortEoiProductsAscending } from './vendorEoiHierarchyUtils';

function eoi(partial: Partial<EOIProduct> & { _id: string }): EOIProduct {
  return {
    productName: 'Product',
    ...partial,
  };
}

describe('compareEoiProductsAscending', () => {
  it('sorts by EOI number ascending with numeric awareness', () => {
    const first = eoi({ _id: '1', eoiNo: 'EOI-2' });
    const second = eoi({ _id: '2', eoiNo: 'EOI-10' });
    expect(compareEoiProductsAscending(first, second)).toBeLessThan(0);
    expect(compareEoiProductsAscending(second, first)).toBeGreaterThan(0);
  });

  it('falls back to product name then product id', () => {
    const a = eoi({ _id: '1', eoiNo: 'EOI-1', productName: 'Alpha', productId: 2 });
    const b = eoi({ _id: '2', eoiNo: 'EOI-1', productName: 'Beta', productId: 1 });
    expect(compareEoiProductsAscending(a, b)).toBeLessThan(0);
  });
});

describe('sortEoiProductsAscending', () => {
  it('returns a new array sorted ascending by EOI number', () => {
    const rows = [
      eoi({ _id: '3', eoiNo: 'EOI-3' }),
      eoi({ _id: '1', eoiNo: 'EOI-1' }),
      eoi({ _id: '2', eoiNo: 'EOI-2' }),
    ];
    const sorted = sortEoiProductsAscending(rows);
    expect(sorted.map((row) => row.eoiNo)).toEqual(['EOI-1', 'EOI-2', 'EOI-3']);
    expect(rows.map((row) => row.eoiNo)).toEqual(['EOI-3', 'EOI-1', 'EOI-2']);
  });
});
