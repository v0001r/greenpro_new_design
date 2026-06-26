import { describe, expect, it } from 'vitest';
import {
  compareRenewProductsFifo,
  enrichRenewHierarchyEoiFromUrnDetails,
  getRenewProductDescription,
  getRenewProductManufacturingUnits,
  getRenewProductManufacturingUnitsFromUrnItem,
} from './vendorRenewProductsHierarchy';
import type { RenewHierarchyEoi } from './vendorRenewProductsHierarchy';
import type { UrnProductDetailsResponseItem } from '@/services/product.service';

describe('compareRenewProductsFifo', () => {
  it('orders by created date ascending (FIFO)', () => {
    const first = {
      created_date: '2026-01-01T00:00:00.000Z',
      product_id: 2,
    };
    const second = {
      created_date: '2026-02-01T00:00:00.000Z',
      product_id: 1,
    };
    expect(compareRenewProductsFifo(first, second)).toBeLessThan(0);
    expect(compareRenewProductsFifo(second, first)).toBeGreaterThan(0);
  });

  it('uses product_id as tiebreaker when created dates match', () => {
    const a = { created_date: '2026-01-01T00:00:00.000Z', product_id: 1 };
    const b = { created_date: '2026-01-01T00:00:00.000Z', product_id: 3 };
    expect(compareRenewProductsFifo(a, b)).toBeLessThan(0);
  });
});

describe('getRenewProductDescription', () => {
  it('reads snake_case product_details string from renew-list rows', () => {
    expect(
      getRenewProductDescription({
        product_details: 'Eco-friendly tile adhesive',
      })
    ).toBe('Eco-friendly tile adhesive');
  });
});

describe('getRenewProductManufacturingUnits', () => {
  it('prefers plantCount on the list row', () => {
    expect(getRenewProductManufacturingUnits({ plantCount: 3 })).toBe(3);
  });

  it('counts plants array when plantCount is missing', () => {
    expect(
      getRenewProductManufacturingUnits({
        plants: [{ eoiNo: 'EOI-1' }, { eoiNo: 'EOI-1' }, { eoiNo: 'EOI-2' }],
      })
    ).toBe(3);
  });
});

describe('getRenewProductManufacturingUnitsFromUrnItem', () => {
  it('counts plants for a specific EOI', () => {
    const item = {
      product_details: {
        _id: '1',
        productId: 1,
        eoiNo: 'EOI-1',
        urnNo: 'URN-1',
        productName: 'A',
        plantCount: 0,
        productDetails: '',
        productType: 1,
        productStatus: 2,
        productRenewStatus: 0,
        urnStatus: 12,
        createdDate: '',
        updatedDate: '',
      },
      category: { _id: 'c', categoryName: 'Cat' },
      manufacturer: {
        _id: 'm',
        manufacturerName: 'M',
        gpInternalId: 'G',
        manufacturerInitial: 'M',
        manufacturerStatus: 1,
      },
      vendor: {
        _id: 'v',
        vendorName: 'V',
        vendorEmail: 'v@test.com',
        vendorPhone: '1',
        vendorDesignation: 'D',
        vendorGst: 'G',
        vendorStatus: 1,
      },
      plants: [
        { eoiNo: 'EOI-1' },
        { eoiNo: 'EOI-1' },
        { eoiNo: 'EOI-1' },
        { eoiNo: 'EOI-2' },
      ],
      payments: [],
    } as unknown as UrnProductDetailsResponseItem;

    expect(getRenewProductManufacturingUnitsFromUrnItem(item, 'EOI-1')).toBe(3);
  });
});

describe('enrichRenewHierarchyEoiFromUrnDetails', () => {
  it('fills units and description from URN details when list row is sparse', () => {
    const eoi: RenewHierarchyEoi = {
      id: '1',
      eoiNumber: 'EOI-1',
      productName: 'Product A',
      category: 'Cat',
      date: '01-01-2026',
      validTill: '01-01-2027',
      units: 0,
      status: 'Certified',
      raw: { eoiNo: 'EOI-1' },
    };

    const urnItem = {
      product_details: {
        _id: '1',
        productId: 1,
        eoiNo: 'EOI-1',
        urnNo: 'URN-1',
        productName: 'Product A',
        plantCount: 2,
        productDetails: 'Detailed description',
        productType: 1,
        productStatus: 2,
        productRenewStatus: 0,
        urnStatus: 12,
        createdDate: '',
        updatedDate: '',
      },
      product_details_list: [
        {
          eoiNo: 'EOI-1',
          plantCount: 2,
          productDetails: 'Detailed description',
        },
      ],
      category: { _id: 'c', categoryName: 'Cat' },
      manufacturer: {
        _id: 'm',
        manufacturerName: 'M',
        gpInternalId: 'G',
        manufacturerInitial: 'M',
        manufacturerStatus: 1,
      },
      vendor: {
        _id: 'v',
        vendorName: 'V',
        vendorEmail: 'v@test.com',
        vendorPhone: '1',
        vendorDesignation: 'D',
        vendorGst: 'G',
        vendorStatus: 1,
      },
      plants: [{ eoiNo: 'EOI-1' }, { eoiNo: 'EOI-1' }],
      payments: [],
    } as unknown as UrnProductDetailsResponseItem;

    const enriched = enrichRenewHierarchyEoiFromUrnDetails(eoi, urnItem);
    expect(enriched.units).toBe(2);
    expect(enriched.raw.productDetails).toBe('Detailed description');
  });
});
