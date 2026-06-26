import { describe, expect, it } from 'vitest';
import {
  isDuplicatePaymentReferenceMessage,
  PAYMENT_REFERENCE_ALREADY_EXISTS,
} from './paymentReferenceValidation';

describe('isDuplicatePaymentReferenceMessage', () => {
  it('detects the expected validation message', () => {
    expect(isDuplicatePaymentReferenceMessage(PAYMENT_REFERENCE_ALREADY_EXISTS)).toBe(true);
    expect(isDuplicatePaymentReferenceMessage('Payment reference number already exists')).toBe(true);
  });

  it('returns false for unrelated errors', () => {
    expect(isDuplicatePaymentReferenceMessage('Invalid payment mode')).toBe(false);
  });
});
