import { describe, expect, it } from 'vitest';
import { buildRenewVendorQuickViewDocumentRows } from '@/lib/renew/renewQuickViewDocuments';

describe('buildRenewVendorQuickViewDocumentRows', () => {
  it('includes renewal payment TDS and cheque uploads in document rows', () => {
    const rows = buildRenewVendorQuickViewDocumentRows(
      [],
      [
        {
          paymentType: 'renew',
          renewalCycleId: 'cycle-1',
          tds_file: '/uploads/renew/tds-proof.pdf',
          cheque_or_dd_file: '/uploads/renew/cheque.jpg',
        },
      ],
      'cycle-1'
    );

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.fileName)).toEqual(
      expect.arrayContaining(['tds-proof.pdf', 'cheque.jpg'])
    );
    expect(rows.some((row) => row.parameter.includes('TDS'))).toBe(true);
    expect(rows.some((row) => row.parameter.includes('Cheque'))).toBe(true);
  });
});
