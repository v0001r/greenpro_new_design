import { describe, expect, it } from 'vitest';
import {
  normalizeVendorUrnListStatusFromApi,
  resolveVendorUrnListDisplayStatus,
} from './vendorUrnListStatus';
import type { EOIProduct } from '@/services/product.service';

const rejectedEoi = { productStatus: 3 } as EOIProduct;
const pendingEoi = { productStatus: 0 } as EOIProduct;
const submittedEoi = { productStatus: 1 } as EOIProduct;

describe('normalizeVendorUrnListStatusFromApi', () => {
  it('maps explicit rejected API labels', () => {
    expect(normalizeVendorUrnListStatusFromApi('Rejected', [rejectedEoi])).toBe('Rejected');
    expect(normalizeVendorUrnListStatusFromApi(3, [rejectedEoi])).toBe('Rejected');
  });

  it('upgrades Inactive to Rejected when all EOIs are rejected', () => {
    expect(normalizeVendorUrnListStatusFromApi('Inactive', [rejectedEoi])).toBe('Rejected');
  });

  it('keeps Inactive when EOIs are not rejected', () => {
    expect(normalizeVendorUrnListStatusFromApi('Inactive', [pendingEoi])).toBe('Inactive');
  });

  it('keeps Active and Pending when not rejected', () => {
    expect(normalizeVendorUrnListStatusFromApi('Active', [submittedEoi])).toBe('Active');
    expect(normalizeVendorUrnListStatusFromApi('Pending', [pendingEoi])).toBe('Pending');
  });

  it('maps certified API status', () => {
    const certifiedEoi = { productStatus: 2 } as EOIProduct;
    expect(normalizeVendorUrnListStatusFromApi('Certified', [certifiedEoi])).toBe('Certified');
    expect(normalizeVendorUrnListStatusFromApi(2, [certifiedEoi])).toBe('Certified');
  });
});

describe('resolveVendorUrnListDisplayStatus', () => {
  it('shows Rejected without remapping', () => {
    expect(resolveVendorUrnListDisplayStatus('Rejected', [rejectedEoi])).toBe('Rejected');
  });

  it('maps Active to Submitted for vendor list badges', () => {
    expect(resolveVendorUrnListDisplayStatus('Active', [submittedEoi])).toBe('Submitted');
  });

  it('shows Inactive and Pending without remapping', () => {
    expect(resolveVendorUrnListDisplayStatus('Inactive', [pendingEoi])).toBe('Inactive');
    expect(resolveVendorUrnListDisplayStatus('Pending', [pendingEoi])).toBe('Pending');
  });
});
