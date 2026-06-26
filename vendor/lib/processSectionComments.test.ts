import { describe, expect, it } from 'vitest';
import {
  canVendorViewProcessAdminComments,
  extractEmbeddedProcessCommentsFromUrnItem,
  urnItemHasCertifiedProduct,
} from './processSectionComments';

describe('canVendorViewProcessAdminComments', () => {
  it('shows comments for certified products even when urn_status is below 11', () => {
    expect(
      canVendorViewProcessAdminComments({
        urnStatus: 8,
        productStatus: 2,
      })
    ).toBe(true);
  });

  it('shows comments when any product on the URN is certified', () => {
    expect(
      canVendorViewProcessAdminComments({
        urnStatus: 0,
        hasCertifiedProductOnUrn: true,
      })
    ).toBe(true);
  });

  it('shows comments after certification fee approval', () => {
    expect(canVendorViewProcessAdminComments({ urnStatus: 10 })).toBe(true);
  });

  it('hides comments before certification fee approval when not certified', () => {
    expect(
      canVendorViewProcessAdminComments({
        urnStatus: 8,
        productStatus: 1,
        certificationPaymentApproved: false,
      })
    ).toBe(false);
  });
});

describe('urnItemHasCertifiedProduct', () => {
  it('detects certified primary product_details', () => {
    expect(
      urnItemHasCertifiedProduct({
        product_details: { productStatus: 2 },
      })
    ).toBe(true);
  });

  it('detects certified row in product_details_list', () => {
    expect(
      urnItemHasCertifiedProduct({
        product_details: { productStatus: 1 },
        product_details_list: [{ productStatus: 2 }],
      })
    ).toBe(true);
  });
});

describe('extractEmbeddedProcessCommentsFromUrnItem', () => {
  it('reads snake_case and camelCase embedded comments', () => {
    expect(
      extractEmbeddedProcessCommentsFromUrnItem({
        process_comments: { productDesign: 'hello' },
      })
    ).toEqual({ productDesign: 'hello' });
    expect(
      extractEmbeddedProcessCommentsFromUrnItem({
        processComments: { productDesign: 'world' },
      })
    ).toEqual({ productDesign: 'world' });
  });
});
