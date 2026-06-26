/**
 * Merge Playwright JSON results into certified-products Excel (Status column).
 * Run after: npm run test:certified-products:json
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const JSON_PATH = path.join(ROOT, "playwright-report", "certified-products-results.json");
const EXCEL_PATH = path.join(ROOT, "playwright-report", "certified-products-playwright-test-cases.xlsx");
const EXCEL_BACKUP = path.join(
  ROOT,
  "..",
  ".git-pull-backup",
  "reports",
  "playwright-certified-products-test-cases.xlsx"
);

function normalizeStatus(test) {
  const statuses = (test.results ?? []).map((r) => String(r.status ?? "").toLowerCase());
  if (statuses.some((s) => s === "failed" || s === "timedout" || s === "interrupted")) return "Failed";
  if (statuses.some((s) => s === "skipped")) return "Skipped";
  if (statuses.some((s) => s === "passed")) return "Passed";
  return "Not Run";
}

function extractTcId(title) {
  const m = String(title ?? "").match(/^([A-Z]{3}-[A-Z]{3}-\d{3})/);
  return m ? m[1] : null;
}

function walkSuites(suites, parents = [], out = []) {
  for (const suite of suites ?? []) {
    const nextParents = suite.title ? [...parents, suite.title] : parents;
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const parts = [...nextParents, spec.title].filter(Boolean);
        out.push({ title: parts.join(" > "), status: normalizeStatus(test) });
      }
    }
    walkSuites(suite.suites ?? [], nextParents, out);
  }
  return out;
}

function applyStatusToWorkbook(filePath, statusByTcId) {
  if (!fs.existsSync(filePath)) {
    console.warn(`Skip missing workbook: ${filePath}`);
    return;
  }
  const wb = xlsx.readFile(filePath);
  for (const sheetName of wb.SheetNames) {
    if (sheetName === "README") continue;
    const ws = wb.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(ws, { defval: "" });
    const updated = rows.map((row) => {
      const tcId = String(row.TC_ID ?? "").trim();
      const status = statusByTcId.get(tcId);
      if (!status) return row;
      return { ...row, Status: status };
    });
    const headers = Object.keys(updated[0] ?? { TC_ID: "" });
    if (!headers.includes("Status")) headers.push("Status");
    wb.Sheets[sheetName] = xlsx.utils.json_to_sheet(updated, { header: headers });
  }
  xlsx.writeFile(wb, filePath);
}

function main() {
  if (!fs.existsSync(JSON_PATH)) {
    throw new Error(`Missing ${JSON_PATH}. Run npm run test:certified-products:json first.`);
  }
  const report = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));
  const cases = walkSuites(report.suites ?? []);
  const statusByTcId = new Map();
  for (const c of cases) {
    const id = extractTcId(c.title);
    if (id) statusByTcId.set(id, c.status);
  }
  applyStatusToWorkbook(EXCEL_PATH, statusByTcId);
  applyStatusToWorkbook(EXCEL_BACKUP, statusByTcId);
  console.log(`Updated Status for ${statusByTcId.size} TC_IDs in Excel report(s).`);
}

main();
