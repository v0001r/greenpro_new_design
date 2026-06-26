/** Read product performance test-report rows from URN details API (vendor parity). */

export type ProductPerformanceTestReportRow = {
  productName: string;
  testReportFileName: string;
};

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function mapProductPerformanceTestReportRow(source: unknown): ProductPerformanceTestReportRow {
  const p =
    source && typeof source === "object" && !Array.isArray(source)
      ? (source as Record<string, unknown>)
      : {};
  return {
    productName: pickString(p.productName, p.product_name),
    testReportFileName: pickString(
      p.testReportFileName,
      p.test_report_file_name,
      p.fileName,
      p.file_name,
    ),
  };
}

function filterPopulatedRows(rows: ProductPerformanceTestReportRow[]): ProductPerformanceTestReportRow[] {
  return rows.filter((row) => row.productName || row.testReportFileName);
}

/**
 * Prefer `product_performance.testReports` (POST snapshot).
 * Falls back to legacy `product_performance_test_reports` or flat fields on `product_performance`.
 */
export function extractProductPerformanceTestReports(
  perf: unknown,
  legacyRows?: unknown[] | null,
): ProductPerformanceTestReportRow[] {
  if (perf && typeof perf === "object" && !Array.isArray(perf)) {
    const obj = perf as Record<string, unknown>;
    if (Array.isArray(obj.testReports) && obj.testReports.length > 0) {
      return filterPopulatedRows(obj.testReports.map(mapProductPerformanceTestReportRow));
    }
    const single = mapProductPerformanceTestReportRow(obj);
    if (single.productName || single.testReportFileName) return [single];
  }

  if (Array.isArray(legacyRows) && legacyRows.length > 0) {
    return filterPopulatedRows(legacyRows.map(mapProductPerformanceTestReportRow));
  }

  if (Array.isArray(perf) && perf.length > 0) {
    return filterPopulatedRows(perf.map(mapProductPerformanceTestReportRow));
  }

  return [];
}

export function extractProductPerformanceTestReportsFromDetailsItems(
  items: Array<{
    product_performance?: unknown;
    product_performance_test_reports?: unknown[] | null;
  }>,
): ProductPerformanceTestReportRow[] {
  for (const item of items) {
    const rows = extractProductPerformanceTestReports(
      item.product_performance,
      item.product_performance_test_reports,
    );
    if (rows.length > 0) return rows;
  }
  return [];
}
