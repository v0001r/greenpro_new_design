/**
 * Merges renewal scenario catalog + unit test results into one workbook.
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const REPORT_DIR = path.join(process.cwd(), "playwright-report");
const SCENARIOS = path.join(REPORT_DIR, "renew-test-cases.xlsx");
const COMBINED_UNIT = path.join(REPORT_DIR, "renew-unit-test-report-combined.xlsx");
const ADMIN_UNIT = path.join(REPORT_DIR, "renew-unit-test-report.xlsx");
const OUTPUT = path.join(REPORT_DIR, "renew-full-test-report.xlsx");

function readSheet(filePath, name) {
  if (!fs.existsSync(filePath)) return [];
  const wb = xlsx.readFile(filePath);
  const sheet = wb.Sheets[name] ?? wb.Sheets[wb.SheetNames[0]];
  return xlsx.utils.sheet_to_json(sheet);
}

const scenarios = readSheet(SCENARIOS, "Scenario Catalog");
const coverage = readSheet(SCENARIOS, "Coverage Matrix");
const unitPath = fs.existsSync(COMBINED_UNIT) ? COMBINED_UNIT : ADMIN_UNIT;
const adminUnit = readSheet(unitPath, "Admin Unit Tests");
const vendorUnit = readSheet(unitPath, "Vendor Unit Tests");
const allUnit = [...adminUnit, ...vendorUnit];

const passed = allUnit.filter((r) => r.Status === "Passed").length;
const failed = allUnit.filter((r) => r.Status === "Failed").length;

const executive = [
  { Metric: "Report", Value: "GreenPro — Renewal Process Full Test Report" },
  { Metric: "Scenario catalog (manual/E2E)", Value: scenarios.length },
  { Metric: "Admin automated unit tests", Value: adminUnit.length },
  { Metric: "Vendor automated unit tests", Value: vendorUnit.length },
  { Metric: "Total automated", Value: allUnit.length },
  { Metric: "Automated passed", Value: passed },
  { Metric: "Automated failed", Value: failed },
  {
    Metric: "Automated pass rate",
    Value: allUnit.length ? `${Math.round((passed / allUnit.length) * 100)}%` : "N/A",
  },
  { Metric: "Generated", Value: new Date().toISOString() },
];

const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(executive), "Executive Summary");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(scenarios), "Scenario Catalog");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(coverage), "Coverage Matrix");
if (adminUnit.length) xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(adminUnit), "Admin Unit Tests");
if (vendorUnit.length) xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(vendorUnit), "Vendor Unit Tests");

fs.mkdirSync(REPORT_DIR, { recursive: true });
xlsx.writeFile(wb, OUTPUT);
console.log(`Full report: ${OUTPUT}`);
