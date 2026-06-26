/** Admin proposal / payment document uploads — PDF and Excel only. */
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
  getStandardDocumentFileError,
  isStandardDocumentFileAllowed,
} from "./standardDocumentUpload";

export const PAYMENT_UPLOAD_MAX_FILE_SIZE_MB = 5;
export const PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES = PAYMENT_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024;

export const PAYMENT_PROPOSAL_FILE_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;

export function isPaymentProposalFile(file: File | null | undefined): boolean {
  return Boolean(file && isStandardDocumentFileAllowed(file));
}

export function getPaymentProposalFileError(file: File | null | undefined): string | undefined {
  const typeError = getStandardDocumentFileError(file);
  if (typeError) return typeError;
  if (file && file.size > PAYMENT_UPLOAD_MAX_FILE_SIZE_BYTES) {
    return `Proposal file must be less than ${PAYMENT_UPLOAD_MAX_FILE_SIZE_MB}MB`;
  }
  return undefined;
}

export function paymentProposalFileSizeHint(): string {
  return `${STANDARD_DOCUMENT_UPLOAD_HINT} Max ${PAYMENT_UPLOAD_MAX_FILE_SIZE_MB}MB per file.`;
}

export { STANDARD_DOCUMENT_USER_MESSAGE };
