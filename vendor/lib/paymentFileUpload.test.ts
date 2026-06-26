import { describe, expect, it } from 'vitest';
import {
  getPaymentFileSizeError,
  isPaymentChequeFile,
  isPaymentProposalFile,
  PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES,
} from './paymentFileUpload';

describe('paymentFileUpload', () => {
  it('accepts pdf cheque uploads within size limit', () => {
    const file = new File(['x'], 'cheque.pdf', { type: 'application/pdf' });
    expect(isPaymentChequeFile(file)).toBe(true);
    expect(getPaymentFileSizeError(file)).toBeUndefined();
  });

  it('rejects oversized proposal files', () => {
    const file = new File([new Uint8Array(PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES + 1)], 'proposal.pdf', {
      type: 'application/pdf',
    });
    expect(isPaymentProposalFile(file)).toBe(true);
    expect(getPaymentFileSizeError(file, 'Proposal file')).toMatch(/less than 5MB/);
  });
});
