/** Vendor/admin payment proof and proposal uploads. */
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_USER_MESSAGE,
  getStandardDocumentFileError,
  isStandardDocumentFileAllowed,
} from './standardDocumentUpload';

export const PAYMENT_UPLOAD_MAX_FILE_SIZE_MB = 5;
export const PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES = PAYMENT_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024;

export const PAYMENT_CHEQUE_FILE_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;
export const PAYMENT_TDS_FILE_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;
export const PAYMENT_PROPOSAL_FILE_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;

export function isPaymentChequeFile(file: File | null | undefined): boolean {
  return Boolean(file && isStandardDocumentFileAllowed(file));
}

export function isPaymentTdsFile(file: File | null | undefined): boolean {
  return Boolean(file && isStandardDocumentFileAllowed(file));
}

export function isPaymentProposalFile(file: File | null | undefined): boolean {
  return Boolean(file && isStandardDocumentFileAllowed(file));
}

export function getPaymentFileSizeError(
  file: File | null | undefined,
  label = 'File'
): string | undefined {
  if (!file) return undefined;
  if (file.size > PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES) {
    return `${label} must be less than ${PAYMENT_UPLOAD_MAX_FILE_SIZE_MB}MB`;
  }
  return undefined;
}

export function paymentFileSizeHint(): string {
  return `${STANDARD_DOCUMENT_USER_MESSAGE}. Max ${PAYMENT_UPLOAD_MAX_FILE_SIZE_MB}MB per file.`;
}

export function validateChequeFile(file: File): string | undefined {
  const typeError = getStandardDocumentFileError(file);
  if (typeError) return typeError;
  return getPaymentFileSizeError(file, 'Cheque or DD file');
}

export function validateTdsFile(file: File): string | undefined {
  const typeError = getStandardDocumentFileError(file);
  if (typeError) return typeError;
  return getPaymentFileSizeError(file, 'TDS file');
}
