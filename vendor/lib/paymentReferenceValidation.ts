import { fetchPayments, type PaymentListRow } from '@/lib/paymentsList';

export const MIN_PAYMENT_REFERENCE_NUMBER_LEN = 3;
export const MAX_PAYMENT_REFERENCE_NUMBER_LEN = 50;
export const PAYMENT_REFERENCE_NUMBER_PATTERN = /^[A-Za-z0-9]+$/;

export const PAYMENT_REFERENCE_ALREADY_EXISTS = 'Payment Reference Number already exists.';

export function normalizePaymentReferenceNumber(value: string): string {
  return value.trim();
}

export function validatePaymentReferenceNumberFormat(value: string): string | undefined {
  const trimmed = normalizePaymentReferenceNumber(value);
  if (!trimmed) return 'Please enter payment reference number';
  if (!PAYMENT_REFERENCE_NUMBER_PATTERN.test(trimmed)) {
    return 'Transaction Reference Number should contain only letters and numbers.';
  }
  if (
    trimmed.length < MIN_PAYMENT_REFERENCE_NUMBER_LEN ||
    trimmed.length > MAX_PAYMENT_REFERENCE_NUMBER_LEN
  ) {
    return 'Transaction Reference Number length is invalid.';
  }
  return undefined;
}

export function isDuplicatePaymentReferenceMessage(message: unknown): boolean {
  const text = String(message ?? '').trim().toLowerCase();
  if (!text) return false;
  return (
    text.includes('payment reference number already exists') ||
    (text.includes('reference') && text.includes('already exists')) ||
    (text.includes('payment reference') && text.includes('duplicate'))
  );
}

export async function findExistingPaymentByReferenceNo(
  referenceNo: string,
  excludeUrnNo?: string
): Promise<PaymentListRow | null> {
  const normalized = referenceNo.trim();
  if (!normalized) return null;

  const { rows } = await fetchPayments({ search: normalized, page: 1, limit: 20, sort: 'desc' });
  const key = normalized.toLowerCase();
  return (
    rows.find((row) => {
      const rowRef = String(row.paymentReferenceNo ?? '').trim().toLowerCase();
      if (rowRef !== key) return false;
      if (excludeUrnNo && String(row.urnNo ?? '').trim() === excludeUrnNo.trim()) return false;
      return true;
    }) ?? null
  );
}

/** Returns true when another URN already uses this reference number. */
export async function isPaymentReferenceNumberTaken(
  referenceNo: string,
  options?: { excludeUrnNo?: string }
): Promise<boolean> {
  const normalized = normalizePaymentReferenceNumber(referenceNo).toLowerCase();
  if (!normalized) return false;

  const excludeUrn = options?.excludeUrnNo?.trim().toLowerCase() ?? '';
  let page = 1;
  const limit = 50;
  const maxPages = 20;

  while (page <= maxPages) {
    const { rows, pagination } = await fetchPayments({
      search: normalizePaymentReferenceNumber(referenceNo),
      page,
      limit,
    });

    const duplicate = rows.some((row) => {
      const rowRef = (row.paymentReferenceNo ?? '').trim().toLowerCase();
      if (rowRef !== normalized) return false;
      const rowUrn = row.urnNo.trim().toLowerCase();
      if (excludeUrn && rowUrn === excludeUrn) return false;
      return true;
    });

    if (duplicate) return true;
    if (page >= pagination.totalPages || rows.length < limit) break;
    page += 1;
  }

  return false;
}
