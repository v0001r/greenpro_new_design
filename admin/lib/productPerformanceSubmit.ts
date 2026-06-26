/** Shared with vendor — build product performance POST payload from table rows only. */

export type ProductPerformanceTableRow = {
  productName: string;
  testReportFileName: string;
};

export type ProductPerformanceTestReportItem = {
  productName: string;
  testReportFileName: string;
};

function normalizeTestReportLabelStem(fileName: string): string {
  const trimmed = String(fileName || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\.[^.]+$/, "").toLowerCase();
}

function testReportDedupeKey(productName: string, testReportFileName: string): string {
  const stem =
    normalizeTestReportLabelStem(testReportFileName) ||
    normalizeTestReportLabelStem(productName);
  return `${String(productName || "").trim().toLowerCase()}__${stem}`;
}

export function normalizeProductPerformanceTableRowsForSubmit(
  rows: ProductPerformanceTableRow[]
): ProductPerformanceTestReportItem[] {
  const byKey = new Map<string, ProductPerformanceTestReportItem>();

  for (const row of rows || []) {
    const productName = String(row?.productName ?? "").trim();
    const testReportFileName = String(row?.testReportFileName ?? "").trim();
    if (!productName && !testReportFileName) continue;

    const key = testReportDedupeKey(productName, testReportFileName);
    const existing = byKey.get(key);
    if (!existing || testReportFileName.length > existing.testReportFileName.length) {
      byKey.set(key, { productName, testReportFileName });
    }
  }

  return Array.from(byKey.values());
}

export function buildProductPerformanceSubmitPayload(
  tableRows: ProductPerformanceTableRow[],
  newFiles: File[]
): { testReports: ProductPerformanceTestReportItem[]; files: File[] } {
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
