import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';
import {
  filterMpWmSupportingDocFiles,
  isMpWmSupportingDocAllowed,
} from './mpWmSupportingDocumentUpload';

export const PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const PRODUCT_PERFORMANCE_TEST_REPORT_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export function isProductPerformanceTestReportAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}

export function filterProductPerformanceTestReportFiles(files: File[]): {
  allowed: File[];
  rejected: File[];
} {
  return filterMpWmSupportingDocFiles(files);
}
