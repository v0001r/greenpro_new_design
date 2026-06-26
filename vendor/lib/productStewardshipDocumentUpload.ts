import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';
import { isMpWmSupportingDocAllowed } from './mpWmSupportingDocumentUpload';

/** Product Stewardship supporting documents (SEA, QM, EPR) — vendor URN. */
export const PRODUCT_STEWARDSHIP_UPLOAD_HELPER_TEXT =
  'If required provide any additional documentation that supports the implemented measures.';

export const PRODUCT_STEWARDSHIP_DOC_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const PRODUCT_STEWARDSHIP_DOC_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export function isProductStewardshipDocAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}
