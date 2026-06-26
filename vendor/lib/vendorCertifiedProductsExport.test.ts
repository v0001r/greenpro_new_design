import { describe, expect, it } from 'vitest';
import { buildCertifiedProductsExportRows } from './vendorCertifiedProductsExport';
import type { CertifiedHierarchyManufacturer } from '@/lib/vendorCertifiedProductsHierarchy';

describe('buildCertifiedProductsExportRows', () => {
  it('flattens certified hierarchy into export rows', () => {
    const manufacturers: CertifiedHierarchyManufacturer[] = [
      {
        id: 'vendor-certified',
        name: 'Acme Corp',
        totalUrns: 1,
        totalEois: 1,
        urns: [
          {
            urn: 'URN-2026-001',
            createdDate: '18-06-2026',
            createdDateIso: '2026-06-18',
            status: 'Pending',
            totalEoi: 1,
            eois: [
              {
                id: 'eoi-1',
                eoiNumber: 'GPMN001',
                clientName: 'Client',
                productName: 'Product A',
                productDetails: 'Details',
                category: 'Laminates',
                sector: '',
                date: '18-06-2026',
                status: 'Certified',
                phone: '',
                email: '',
                location: '',
                state: '',
                city: '',
                raw: {
                  validtillDate: '2027-12-31T00:00:00.000Z',
                  hpUnits: 3,
                },
              },
            ],
          },
        ],
      },
    ];

    const rows = buildCertifiedProductsExportRows(manufacturers, () => 3);
    expect(rows).toEqual([
      {
        URN: 'URN-2026-001',
        'EOI No': 'GPMN001',
        'Product Name': 'Product A',
        Category: 'Laminates',
        Units: 3,
        'Valid Till': '31-12-2027',
        Status: 'Certified',
      },
    ]);
  });
});
