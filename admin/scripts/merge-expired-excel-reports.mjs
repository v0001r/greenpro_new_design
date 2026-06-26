/**
 * Merges expired products scenario catalog + unit test results into one workbook.
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const REPORT_DIR = path.join(process.cwd(), "playwright-report");
const SCENARIOS = path.join(REPORT_DIR, "expired-products-test-cases.xlsx");
const UNIT = path.join(REPORT_DIR, "expired-unit-test-report.xlsx");
const OUTPUT = path.join(REPORT_DIR, "expired-full-test-report.xlsx");

function readSheet(filePath, name) {
  if (!fs.existsSync(filePath)) return [];
  const wb = xlsx.readFile(filePath);
  const sheet = wb.Sheets[name] ?? wb.Sheets[wb.SheetNames[0]];
  return xlsx.utils.sheet_to_json(sheet);
}

const scenarios = readSheet(SCENARIOS, "Scenario Catalog");
const coverage = readSheet(SCENARIOS, "Coverage Matrix");
const unit = readSheet(UNIT, "Unit Test Results");
const unitSummary = readSheet(UNIT, "Summary");

const passed = unit.filter((r) => r.Status === "Passed").length;
const failed = unit.filter((r) => r.Status === "Failed").length;

const executive = [
  { Metric: "Report", Value: "GreenPro — Expired Products Full Test Report" },
  { Metric: "Scenario catalog (manual/E2E)", Value: scenarios.length },
  { Metric: "Automated unit tests", Value: unit.length },
  { Metric: "Unit tests passed", Value: passed },
  { Metric: "Unit tests failed", Value: failed },
  {
    Metric: "Unit pass rate",
    Value: unit.length ? `${Math.round((passed / unit.length) * 100)}%` : "N/A",
  },
  { Metric: "Generated", Value: new Date().toISOString() },
  ...unitSummary.map((r) => ({ Metric: `Unit ${r.Metric}`, Value: r.Value })),
];

const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(executive), "Executive Summary");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(scenarios), "Scenario Catalog");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(coverage), "Coverage Matrix");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(unit), "Unit Test Results");

fs.mkdirSync(REPORT_DIR, { recursive: true });
xlsx.writeFile(wb, OUTPUT);
console.log(`Full report: ${OUTPUT}`);
