import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  isMpWmSupportingDocAllowed,
  MP_WM_SUPPORTING_DOC_ACCEPT,
  MP_WM_SUPPORTING_DOC_USER_MESSAGE,
} from './mpWmSupportingDocumentUpload';

/** URN details — all document / supporting-file uploads (every tab). */
export const URN_DETAILS_DOCUMENT_USER_MESSAGE = MP_WM_SUPPORTING_DOC_USER_MESSAGE;

export const URN_DETAILS_DOCUMENT_ACCEPT: DropzoneAccept = MP_WM_SUPPORTING_DOC_ACCEPT;

export function isUrnDetailsDocumentAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}
