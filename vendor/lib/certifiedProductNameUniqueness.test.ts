import { describe, expect, it } from 'vitest';
import {
  PRODUCT_NAME_ALREADY_EXISTS_MESSAGE,
  getProductNameDuplicateError,
  isApiPendingNameChangeRequestMessage,
  isApiProductNameDuplicateMessage,
  normalizeProductNameKey,
} from './certifiedProductNameUniqueness';

describe('certifiedProductNameUniqueness', () => {
  it('detects duplicate names case-insensitively', () => {
    expect(
      getProductNameDuplicateError('Widget Pro', ['Existing Widget', 'widget pro'], {
        excludeName: 'Old Name',
      })
    ).toBe(PRODUCT_NAME_ALREADY_EXISTS_MESSAGE);
  });

  it('allows the current product name when excluded', () => {
    expect(
      getProductNameDuplicateError('Same Name', ['Same Name', 'Other'], {
        excludeName: 'Same Name',
      })
    ).toBeUndefined();
  });

  it('excludes all rows for the same product id', () => {
    expect(
      getProductNameDuplicateError(
        'Unique Locker Name',
        [
          { productId: 'p1', name: 'Test Product 4' },
          { productId: 'p2', name: 'Unique Locker Name' },
        ],
        { excludeProductId: 'p2' }
      )
    ).toBeUndefined();
  });

  it('does not treat sql-keyword-containing names as duplicates of stripped forms', () => {
    expect(
      getProductNameDuplicateError('OR Gate Panel', ['Gate Panel'], {
        excludeName: 'Old Name',
      })
    ).toBeUndefined();
  });

  it('normalizes keys for comparison', () => {
    expect(normalizeProductNameKey('  AbC  ')).toBe('abc');
  });

  it('does not treat pending name change requests as duplicate product names', () => {
    const message = 'A pending request already exists for this product.';
    expect(isApiPendingNameChangeRequestMessage(message)).toBe(true);
    expect(isApiProductNameDuplicateMessage(message)).toBe(false);
  });
});
