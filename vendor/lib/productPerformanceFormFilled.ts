import type { TestReportItem } from '@/services/productPerformance.service';
import { anyTestReportRowFilled } from './formPartialFieldFilled';
import {
  FORM_AT_LEAST_ONE_FIELD_MESSAGE,
  normalizeVendorEmptyFormApiMessage,
} from './formAtLeastOneFieldMessage';
import { getProductPerformanceDocumentsFromUrn } from './productPerformanceDocuments';

export const PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE = FORM_AT_LEAST_ONE_FIELD_MESSAGE;

export function normalizeProductPerformanceApiErrorMessage(message: unknown): string {
  const text = String(message ?? '').trim();
  if (!text) return 'Failed to save Product Performance';
  if (/already submitted|edit before resubmitting|duplicate submission/i.test(text)) {
    return 'Save again after changing a field, or use Save & Next when data is unchanged to continue.';
  }
  return normalizeVendorEmptyFormApiMessage(text, text);
}

/** True when the vendor has entered at least one Product Performance field in the current form. */
export function hasAnyProductPerformanceFormFieldFilled(input: {
  testReportRows: TestReportItem[];
  performanceTestReportFiles: File[];
  /** Prefilled from product details — does not count unless the user edits product name. */
  defaultProductName?: string;
  hasExistingPerformanceDocs?: boolean;
  urnData?: unknown;
}): boolean {
  const existingDocs =
    input.hasExistingPerformanceDocs ??
    getProductPerformanceDocumentsFromUrn(input.urnData).length > 0;
  if (existingDocs) return true;

  if (input.performanceTestReportFiles.length > 0) return true;

  return anyTestReportRowFilled(input.testReportRows, input.defaultProductName);
}

/** True when this URN already has saved Product Performance content (used for no-op navigation). */
export function hasPersistedProductPerformanceData(input: {
  hasExistingPerformanceDocs: boolean;
  existingTestReports: TestReportItem[];
  urnData?: unknown;
}): boolean {
  const hasDocs =
    input.hasExistingPerformanceDocs ||
    getProductPerformanceDocumentsFromUrn(input.urnData).length > 0;
  return hasDocs || (input.existingTestReports?.length ?? 0) > 0;
}

export { getProductPerformanceDocumentsFromUrn, isProductPerformanceDocument } from './productPerformanceDocuments';
