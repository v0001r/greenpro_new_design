import { getBackendApiOrigin } from '@/lib/apiEnv';
import { formatPaymentCreatedOn } from '@/lib/paymentsList';
import { PAYMENT_FILE_FIELD_KEYS, pickPaymentFileRef } from '@/lib/urnCertificationDocuments';

export function resolvePaymentFileUrl(path?: string): string {
  const raw = String(path ?? '').trim().replace(/\\/g, '/');
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = getBackendApiOrigin().replace(/\/+$/, '');
  return `${base}/${raw.replace(/^\/+/, '')}`;
}

export function paymentFileBasename(path?: string): string {
  const normalized = String(path ?? '').replace(/\\/g, '/');
  const segment = normalized.split('/').filter(Boolean).pop();
  return segment || String(path ?? '');
}

export function pickPaymentProposalFilePath(
  payment: Record<string, unknown> | null | undefined
): string {
  if (!payment) return '';
  return pickPaymentFileRef(payment, PAYMENT_FILE_FIELD_KEYS.proposal);
}

export function pickPaymentTdsFilePath(payment: Record<string, unknown> | null | undefined): string {
  if (!payment) return '';
  return pickPaymentFileRef(payment, PAYMENT_FILE_FIELD_KEYS.tds);
}

export function pickPaymentChequeFilePath(
  payment: Record<string, unknown> | null | undefined
): string {
  if (!payment) return '';
  return pickPaymentFileRef(payment, PAYMENT_FILE_FIELD_KEYS.cheque);
}

export function formatPaymentFileUploadDate(payment: Record<string, unknown> | null | undefined): string {
  if (!payment) return '—';
  const raw = String(
    payment.updatedDate ??
      payment.updated_date ??
      payment.updatedAt ??
      payment.updated_at ??
      payment.createdDate ??
      payment.created_date ??
      payment.createdAt ??
      payment.created_at ??
      ''
  ).trim();
  return formatPaymentCreatedOn(raw);
}
