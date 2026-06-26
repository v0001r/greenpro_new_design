import { describe, expect, it } from 'vitest';
import {
  getVendorAccountStatus,
  getVendorProfileFormValues,
  isVendorAccountStatusKnown,
  isVendorMainSidebarAccessible,
  isVendorProfileCompleteForDashboard,
  looksLikeVendorUploadReference,
  parseVendorProfilePayload,
  resolveVendorMediaUrl,
} from './vendorProfile';

describe('vendorProfile parsing', () => {
  it('hoists nested manufacturer, vendor status, documents, and contacts', () => {
    const payload = {
      success: true,
      manufacturerStatus: 1,
      vendor_status: 1,
      data: {
        manufacturer: {
          manufacturerName: 'Acme Corp',
          manufacturerStatus: 1,
          companyLogo: '/uploads/logo.png',
          gstDocument: '/uploads/gst.pdf',
          panDocument: '/uploads/pan.pdf',
        },
        vendor: {
          vendorName: 'Jane Vendor',
          vendorEmail: 'jane@acme.com',
          vendorPhone: '+919876543210',
          vendorDesignation: 'Director',
          vendorStatus: 1,
        },
        technicalContact: {
          name: 'Tech Lead',
          email_id: 'tech@acme.com',
          phone_number: '+919111111111',
          designation: 'Engineer',
        },
        marketingContact: {
          name: 'Marketing Lead',
          email_id: 'mkt@acme.com',
          phone_number: '+919222222222',
          designation: 'Manager',
        },
      },
    };

    const values = getVendorProfileFormValues(payload);
    expect(isVendorProfileCompleteForDashboard(values)).toBe(true);
    expect(isVendorMainSidebarAccessible(payload)).toBe(true);
  });

  it('reads documents from nested manufacturer without losing them during merge', () => {
    const payload = {
      data: {
        vendor_name: 'Jane Vendor',
        vendor_email: 'jane@acme.com',
        vendor_phone: '+919876543210',
        vendor_designation: 'Director',
        vendor_status: 1,
        manufacturer: {
          manufacturerName: 'Acme Corp',
          manufacturerStatus: 1,
          manufacturerImage: '/uploads/logo.png',
          gstDocument: '/uploads/gst.pdf',
          panDocument: '/uploads/pan.pdf',
        },
        contacts: {
          technicalContact: {
            name: 'Tech Lead',
            email_id: 'tech@acme.com',
            phone_number: '+919111111111',
            designation: 'Engineer',
          },
          marketingContact: {
            name: 'Marketing Lead',
            email_id: 'mkt@acme.com',
            phone_number: '+919222222222',
            designation: 'Manager',
          },
        },
      },
    };

    const values = getVendorProfileFormValues(payload);
    expect(values.companyLogoUrl).toContain('/uploads/logo.png');
    expect(values.gstDocumentUrl).toContain('/uploads/gst.pdf');
    expect(values.panDocumentUrl).toContain('/uploads/pan.pdf');
    expect(isVendorProfileCompleteForDashboard(values)).toBe(true);
    expect(isVendorMainSidebarAccessible(payload)).toBe(true);
  });

  it('reads contacts from a nested contacts block', () => {
    const payload = {
      data: {
        manufacturerStatus: 1,
        vendor_status: 1,
        manufacturerName: 'Acme Corp',
        vendor_name: 'Jane Vendor',
        vendor_email: 'jane@acme.com',
        vendor_phone: '+919876543210',
        vendor_designation: 'Director',
        companyLogo: '/uploads/logo.png',
        gstDocument: '/uploads/gst.pdf',
        panDocument: '/uploads/pan.pdf',
        contacts: {
          technicalContact: {
            name: 'Tech Lead',
            email_id: 'tech@acme.com',
            phone_number: '+919111111111',
            designation: 'Engineer',
          },
          marketingContact: {
            name: 'Marketing Lead',
            email_id: 'mkt@acme.com',
            phone_number: '+919222222222',
            designation: 'Manager',
          },
        },
      },
    };

    const profile = parseVendorProfilePayload(payload);
    expect(profile?.technicalContact).toBeTruthy();
    expect(profile?.marketingContact).toBeTruthy();
    expect(isVendorMainSidebarAccessible(payload)).toBe(true);
  });
});

describe('isVendorAccountStatusKnown', () => {
  it('returns false when vendor_status is absent (partial PATCH payloads)', () => {
    const profile = parseVendorProfilePayload({
      data: {
        vendor_name: 'Jane Vendor',
        vendor_email: 'jane@acme.com',
        manufacturerName: 'Acme Corp',
      },
    });
    expect(isVendorAccountStatusKnown(profile)).toBe(false);
    expect(getVendorAccountStatus(profile)).toBe(0);
  });

  it('returns true when vendor_status is explicitly set', () => {
    const profile = parseVendorProfilePayload({ data: { vendor_status: 1, vendor_name: 'Jane' } });
    expect(isVendorAccountStatusKnown(profile)).toBe(true);
    expect(getVendorAccountStatus(profile)).toBe(1);
  });
});

describe('vendor profile media URLs', () => {
  it('does not treat PAN numbers as upload paths', () => {
    expect(looksLikeVendorUploadReference('ABCDE1234F')).toBe(false);
    expect(resolveVendorMediaUrl('ABCDE1234F')).toBeNull();
  });

  it('reads logo and PAN documents from API aliases', () => {
    const values = getVendorProfileFormValues({
      data: {
        manufacturerImage: '/uploads/vendor/logo.png',
        vendor_pan: '/uploads/vendor/pan.jpg',
        gstDocument: '/uploads/vendor/gst.jpg',
        vendor_name: 'Jane',
        vendor_email: 'jane@acme.com',
        vendor_phone: '+919876543210',
        vendor_designation: 'Director',
        vendor_status: 1,
        manufacturerStatus: 1,
      },
    });
    expect(values.companyLogoUrl).toContain('/uploads/vendor/logo.png');
    expect(values.panDocumentUrl).toContain('/uploads/vendor/pan.jpg');
    expect(values.gstDocumentUrl).toContain('/uploads/vendor/gst.jpg');
  });

  it('prefers PAN document path over PAN number text', () => {
    const values = getVendorProfileFormValues({
      data: {
        manufacturerName: 'Acme Corp',
        vendor_name: 'Jane',
        vendor_email: 'jane@acme.com',
        vendor_phone: '+919876543210',
        vendor_designation: 'Director',
        vendor_status: 1,
        manufacturerStatus: 1,
        panNumber: 'ABCDE1234F',
        pan: '/uploads/vendor/pan-card.jpg',
        companyLogo: '/uploads/vendor/logo.png',
        gstDocument: '/uploads/vendor/gst.jpg',
      },
    });
    expect(values.panDocumentUrl).toContain('/uploads/vendor/pan-card.jpg');
  });

  it('reads PAN document from pan field when panNumber is absent', () => {
    const values = getVendorProfileFormValues({
      data: {
        manufacturerName: 'Acme Corp',
        vendor_name: 'Jane',
        vendor_email: 'jane@acme.com',
        vendor_phone: '+919876543210',
        vendor_designation: 'Director',
        vendor_status: 1,
        manufacturerStatus: 1,
        pan: '/uploads/vendor/pan.pdf',
        companyLogo: '/uploads/vendor/logo.png',
        gstDocument: '/uploads/vendor/gst.jpg',
      },
    });
    expect(values.panDocumentUrl).toContain('/uploads/vendor/pan.pdf');
  });
});
