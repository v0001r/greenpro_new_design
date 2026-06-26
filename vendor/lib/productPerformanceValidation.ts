/**
 * Product Performance tab — test report rows and upload validation (vendor URN).
 */

import { containsHtmlTags, containsScriptInjection } from './productDescriptionValidation';
import {
  filterProductPerformanceTestReportFiles,
  PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE,
} from './productPerformanceTestReportUpload';

export const PRODUCT_PERFORMANCE_FIELD_MIN = 3;
export const PRODUCT_PERFORMANCE_FIELD_MAX = 250;

const MEANINGFUL_CHAR = /[A-Za-z0-9]/;

export type ProductPerformanceTestReportRow = {
  productName: string;
  testReportFileName: string;
};

function trimField(value: string): string {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .trim();
}

export function hasOnlySpecialCharacters(value: string): boolean {
  const trimmed = trimField(value);
  if (!trimmed) return true;
  return !MEANINGFUL_CHAR.test(trimmed);
}

/** Strip extension for dedupe (matches URN page submit logic). */
export function normalizeTestReportLabelStem(fileName: string): string {
  const trimmed = String(fileName || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\.[^.]+$/, '').toLowerCase();
}

export function testReportRowDedupeKey(
  productName: string,
  testReportFileName: string
): string {
  const stem =
    normalizeTestReportLabelStem(testReportFileName) ||
    normalizeTestReportLabelStem(productName);
  return `${trimField(productName).toLowerCase()}__${stem}`;
}

function testReportFieldError(
  label: string,
  raw: string,
  normalized: string
): string | null {
  if (!normalized) return `${label} is required.`;
  if (normalized.length < PRODUCT_PERFORMANCE_FIELD_MIN) {
    return `${label} must be at least ${PRODUCT_PERFORMANCE_FIELD_MIN} characters.`;
  }
  if (normalized.length > PRODUCT_PERFORMANCE_FIELD_MAX) {
    return `${label} must be ${PRODUCT_PERFORMANCE_FIELD_MAX} characters or less.`;
  }
  if (containsHtmlTags(raw) || containsScriptInjection(raw)) {
    return `${label}: HTML or script content is not allowed.`;
  }
  if (hasOnlySpecialCharacters(normalized)) {
    return `${label} cannot contain only special characters.`;
  }
  return null;
}

export function normalizeProductPerformanceTestReportsForSubmit(
  rows: ProductPerformanceTestReportRow[]
): ProductPerformanceTestReportRow[] {
  const byKey = new Map<string, ProductPerformanceTestReportRow>();

  for (const row of rows || []) {
    const productName = trimField(row?.productName ?? '');
    const testReportFileName = trimField(row?.testReportFileName ?? '');
    if (!productName && !testReportFileName) continue;

    const key = testReportRowDedupeKey(productName, testReportFileName);
    const existing = byKey.get(key);
    if (
      !existing ||
      testReportFileName.length > existing.testReportFileName.length
    ) {
      byKey.set(key, { productName, testReportFileName });
    }
  }

  return Array.from(byKey.values());
}

export type ProductPerformanceRowFieldErrors = {
  productName?: string;
  testReportFileName?: string;
};

export type ProductPerformanceTestReportsLiveValidation = {
  rowErrors: ProductPerformanceRowFieldErrors[];
  tableError: string | null;
};

export function getProductPerformanceTestReportsLiveValidation(
  rows: ProductPerformanceTestReportRow[]
): ProductPerformanceTestReportsLiveValidation {
  const list = rows ?? [];
  const rowErrors: ProductPerformanceRowFieldErrors[] = list.map(() => ({}));
  let completeRowCount = 0;
  const keyToIndices = new Map<string, number[]>();

  for (let i = 0; i < list.length; i++) {
    const productRaw = String(list[i]?.productName ?? '');
    const fileRaw = String(list[i]?.testReportFileName ?? '');
    const productName = trimField(productRaw);
    const testReportFileName = trimField(fileRaw);

    const hasProduct = Boolean(productName);
    const hasFile = Boolean(testReportFileName);

    if (!hasProduct && !hasFile) continue;

    if (!hasProduct) {
      rowErrors[i].productName = 'Product Name is required.';
    } else {
      const err = testReportFieldError('Product Name', productRaw, productName);
      if (err) rowErrors[i].productName = err;
    }

    if (!hasFile) {
      rowErrors[i].testReportFileName = 'File Name of the Test Report is required.';
    } else {
      const err = testReportFieldError(
        'File Name of the Test Report',
        fileRaw,
        testReportFileName
      );
      if (err) rowErrors[i].testReportFileName = err;
    }

    if (hasProduct && hasFile) {
      completeRowCount += 1;
      const key = testReportRowDedupeKey(productName, testReportFileName);
      const indices = keyToIndices.get(key) ?? [];
      indices.push(i);
      keyToIndices.set(key, indices);
    }
  }

  for (const indices of keyToIndices.values()) {
    if (indices.length < 2) continue;
    const duplicateMsg = 'Duplicate row.';
    for (const idx of indices) {
      if (!rowErrors[idx].productName) rowErrors[idx].productName = duplicateMsg;
      if (!rowErrors[idx].testReportFileName) rowErrors[idx].testReportFileName = duplicateMsg;
    }
  }

  const hasPartialOrComplete = list.some((row) => {
    const p = trimField(row?.productName ?? '');
    const f = trimField(row?.testReportFileName ?? '');
    return Boolean(p || f);
  });

  let tableError: string | null = null;
  if (completeRowCount === 0 && hasPartialOrComplete) {
    tableError =
      'Complete both fields in at least one row (3–250 characters each, no duplicates).';
  }

  return { rowErrors, tableError };
}

export function getProductPerformanceTestReportsValidationError(
  rows: ProductPerformanceTestReportRow[]
): string | null {
  const live = getProductPerformanceTestReportsLiveValidation(rows);
  for (let i = 0; i < live.rowErrors.length; i++) {
    const row = live.rowErrors[i];
    if (row.productName) return `Row ${i + 1}: ${row.productName}`;
    if (row.testReportFileName) return `Row ${i + 1}: ${row.testReportFileName}`;
  }
  if (live.tableError) return live.tableError;

  const hasComplete = rows.some((row) => {
    const p = trimField(row?.productName ?? '');
    const f = trimField(row?.testReportFileName ?? '');
    return Boolean(p && f);
  });
  if (!hasComplete) {
    return 'Add at least one complete test report row.';
  }
  return null;
}

export function getProductPerformanceTestReportFilesValidationError(
  files: File[]
): string | null {
  const { rejected } = filterProductPerformanceTestReportFiles(files);
  if (rejected.length > 0) return PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE;
  return null;
}

export type ProductPerformanceFormValidationInput = {
  testReportRows: ProductPerformanceTestReportRow[];
  testReportFiles: File[];
};

export function validateProductPerformanceForm(
  input: ProductPerformanceFormValidationInput
): string | null {
  return (
    getProductPerformanceTestReportsValidationError(input.testReportRows) ??
    getProductPerformanceTestReportFilesValidationError(input.testReportFiles)
  );
}
