import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  filterStandardDocumentFiles,
  isStandardDocumentFileAllowed,
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';

/**
 * Manufacturing Process + Waste Management supporting uploads (vendor URN flow).
 * Uses the portal-wide standard document formats.
 */

export const MP_WM_SUPPORTING_DOC_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const MP_WM_SUPPORTING_DOC_UPLOAD_HINT = STANDARD_DOCUMENT_UPLOAD_HINT;

export const MP_WM_SUPPORTING_DOC_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export function isMpWmSupportingDocAllowed(file: File): boolean {
  return isStandardDocumentFileAllowed(file);
}

export function filterMpWmSupportingDocFiles(files: File[]): {
  allowed: File[];
  rejected: File[];
} {
  return filterStandardDocumentFiles(files);
}
