/**
 * Merges scenario catalog + unit test results into one workbook.
 * Run after: npm run test:urn-tab-review:excel (without this as final step)
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const REPORT_DIR = path.join(ROOT, "playwright-report");
const SCENARIOS_PATH = path.join(REPORT_DIR, "urn-tab-review-test-cases.xlsx");
const UNIT_PATH = path.join(REPORT_DIR, "urn-tab-review-unit-test-report.xlsx");
const OUTPUT_PATH = path.join(REPORT_DIR, "urn-tab-review-full-test-report.xlsx");

function readSheet(filePath, sheetName) {
  if (!fs.existsSync(filePath)) return [];
  const wb = xlsx.readFile(filePath);
  const sheet = wb.Sheets[sheetName] ?? wb.Sheets[wb.SheetNames[0]];
  return xlsx.utils.sheet_to_json(sheet);
}

const scenarios = readSheet(SCENARIOS_PATH, "Scenario Catalog");
const unitResults = readSheet(UNIT_PATH, "Unit Test Results");
const unitSummary = readSheet(UNIT_PATH, "Summary");

const passed = unitResults.filter((r) => r.Status === "Passed").length;
const failed = unitResults.filter((r) => r.Status === "Failed").length;

const executiveSummary = [
  { Metric: "Report", Value: "URN Tab Review — Full Test Report" },
  { Metric: "Scenario catalog count", Value: scenarios.length },
  { Metric: "Automated unit tests", Value: unitResults.length },
  { Metric: "Unit tests passed", Value: passed },
  { Metric: "Unit tests failed", Value: failed },
  {
    Metric: "Unit pass rate",
    Value: unitResults.length ? `${Math.round((passed / unitResults.length) * 100)}%` : "N/A",
  },
  { Metric: "Generated", Value: new Date().toISOString() },
  ...unitSummary.map((r) => ({ Metric: `Unit: ${r.Metric}`, Value: r.Value })),
];

const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(executiveSummary), "Executive Summary");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(scenarios), "Scenario Catalog");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(unitResults), "Unit Test Results");

fs.mkdirSync(REPORT_DIR, { recursive: true });
xlsx.writeFile(wb, OUTPUT_PATH);
console.log(`Merged Excel written: ${OUTPUT_PATH}`);
