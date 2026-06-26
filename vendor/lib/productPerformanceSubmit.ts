import type { TestReportItem } from '@/services/productPerformance.service';

export type ProductPerformanceTableRow = {
  productName: string;
  testReportFileName: string;
};

function normalizeTestReportLabelStem(fileName: string): string {
  const trimmed = String(fileName || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\.[^.]+$/, '').toLowerCase();
}

function testReportDedupeKey(productName: string, testReportFileName: string): string {
  const stem =
    normalizeTestReportLabelStem(testReportFileName) ||
    normalizeTestReportLabelStem(productName);
  return `${String(productName || '').trim().toLowerCase()}__${stem}`;
}

export function normalizeProductPerformanceTableRowsForSubmit(
  rows: ProductPerformanceTableRow[]
): TestReportItem[] {
  const byKey = new Map<string, TestReportItem>();

  for (const row of rows || []) {
    const productName = String(row?.productName ?? '').trim();
    const testReportFileName = String(row?.testReportFileName ?? '').trim();
    if (!productName && !testReportFileName) continue;

    const key = testReportDedupeKey(productName, testReportFileName);
    const existing = byKey.get(key);
    if (!existing || testReportFileName.length > existing.testReportFileName.length) {
      byKey.set(key, { productName, testReportFileName });
    }
  }

  return Array.from(byKey.values());
}

/**
 * Build POST body fields from the test report table + new uploads.
 * Does not substitute URN product name when the user cleared the product name field.
 */
function fileStem(fileName: string): string {
  const trimmed = String(fileName || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\.[^.]+$/, '');
}

/** When the user only uploads files, synthesize test-report rows so the renew API can persist metadata. */
export function augmentTestReportsWithUploadedFiles(
  reports: TestReportItem[],
  files: File[],
  defaultProductName = ''
): TestReportItem[] {
  if (files.length === 0) return reports;

  const merged = [...reports];
  const seen = new Set(
    merged.map((r) => testReportDedupeKey(r.productName, r.testReportFileName))
  );

  for (const file of files) {
    const testReportFileName = fileStem(file.name) || file.name;
    const productName = defaultProductName.trim();
    const key = testReportDedupeKey(productName, testReportFileName);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ productName, testReportFileName });
  }

  return merged;
}

export function buildProductPerformanceSubmitPayload(
  tableRows: ProductPerformanceTableRow[],
  newFiles: File[]
): { testReports: TestReportItem[]; files: File[] } {
  const populated = tableRows
    .filter((row) => row.productName.trim() || row.testReportFileName.trim())
    .map((row) => ({
      productName: row.productName.trim(),
      testReportFileName: row.testReportFileName.trim(),
    }));

  return {
    testReports: normalizeProductPerformanceTableRowsForSubmit(populated),
    files: [...newFiles],
  };
}
