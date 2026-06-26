import { describe, expect, it } from "vitest";
import {
  extractProductPerformanceTestReports,
  mapProductPerformanceTestReportRow,
} from "./productPerformanceFromUrn";

describe("productPerformanceFromUrn", () => {
  it("maps snake_case API fields", () => {
    expect(
      mapProductPerformanceTestReportRow({
        product_name: "Widget",
        test_report_file_name: "lab-2024.pdf",
      }),
    ).toEqual({ productName: "Widget", testReportFileName: "lab-2024.pdf" });
  });

  it("prefers embedded testReports over legacy flat fields", () => {
    const rows = extractProductPerformanceTestReports(
      {
        productName: "ignored",
        testReports: [{ productName: "sdfsdf", testReportFileName: "report.pdf" }],
      },
      [{ productName: "legacy", testReportFileName: "old.pdf" }],
    );
    expect(rows).toEqual([{ productName: "sdfsdf", testReportFileName: "report.pdf" }]);
  });

  it("falls back to product_performance_test_reports", () => {
    const rows = extractProductPerformanceTestReports(null, [
      { productName: "A", testReportFileName: "b.pdf" },
    ]);
    expect(rows).toHaveLength(1);
  });
});
