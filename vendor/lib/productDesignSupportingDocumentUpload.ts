import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';
import {
  filterMpWmSupportingDocFiles,
  isMpWmSupportingDocAllowed,
} from './mpWmSupportingDocumentUpload';

export const PRODUCT_DESIGN_SUPPORTING_DOC_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const PRODUCT_DESIGN_ECO_VISION_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const PRODUCT_DESIGN_SUPPORTING_DOC_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export const PRODUCT_DESIGN_ECO_VISION_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export function isProductDesignSupportingDocAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}

export function isProductDesignEcoVisionDocAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}

export function filterProductDesignSupportingFiles(files: File[]): {
  allowed: File[];
  rejected: File[];
} {
  return filterMpWmSupportingDocFiles(files);
}
