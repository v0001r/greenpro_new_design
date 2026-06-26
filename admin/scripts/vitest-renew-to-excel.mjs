/**
 * Converts Vitest JSON for renewal unit tests into Excel.
 * Inputs: playwright-report/renew-vitest-admin.json (required)
 *         playwright-report/renew-vitest-vendor.json (optional)
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const REPORT_DIR = path.join(ROOT, "playwright-report");
const ADMIN_JSON = path.join(REPORT_DIR, "renew-vitest-admin.json");
const VENDOR_JSON = path.join(REPORT_DIR, "renew-vitest-vendor.json");
const OUTPUT_ADMIN = path.join(REPORT_DIR, "renew-unit-test-report.xlsx");
const OUTPUT_COMBINED = path.join(REPORT_DIR, "renew-unit-test-report-combined.xlsx");

function moduleFromFile(fileName) {
  const base = path.basename(String(fileName ?? ""), ".test.ts");
  const map = {
    payments: "Payments (cycle scope)",
    renewCycleContext: "Renewal cycle context",
    renewProcessBundles: "Process bundles (Mfg/WM)",
    productDiscontinue: "Product discontinue",
    processManufacturingAggregate: "Manufacturing aggregate",
    renewDetailsShape: "Renew details shape",
    renewQuickViewProducts: "Quick view products",
    renewProductPerformancePayload: "Product performance payload",
    renewProductPerformanceHydration: "Product performance hydration",
    renewableEnergyUtilization: "Renewable energy (Mfg)",
  };
  return map[base] ?? base;
}

function flattenTasks(tasks, suitePath = [], meta = {}) {
  const rows = [];
  for (const task of tasks ?? []) {
    const name = String(task.name ?? "");
    const pathParts = [...suitePath, name].filter(Boolean);
    if (task.type === "suite" && Array.isArray(task.tasks)) {
      rows.push(...flattenTasks(task.tasks, pathParts, meta));
      continue;
    }
    if (task.type !== "test") continue;
    const fullName = pathParts.join(" › ");
    const result = (task.results ?? [])[0];
    const status = String(result?.status ?? "unknown");
    const mapped =
      status === "pass" ? "Passed" : status === "fail" ? "Failed" : status === "skip" ? "Skipped" : status;
    rows.push({
      TestCaseID: `${meta.idPrefix}-${String(rows.length + 1).padStart(3, "0")}`,
      App: meta.app ?? "Admin",
      Module: moduleFromFile(meta.fileName) || pathParts[0] || "Renew",
      Suite: pathParts[0] ?? "",
      Scenario: pathParts.slice(1).join(" — ") || name,
      FullName: fullName,
      SourceFile: meta.sourceFile ?? "",
      Status: mapped,
      DurationMs: result?.duration != null ? Math.round(result.duration) : "",
      Error: result?.error?.message ? String(result.error.message).slice(0, 500) : "",
      Priority: "High",
      Type: "Unit (automated)",
    });
  }
  return rows;
}

function parseVitestJson(jsonPath, meta) {
  if (!fs.existsSync(jsonPath)) return [];
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const rows = [];

  if (Array.isArray(raw.testResults) && raw.testResults[0]?.assertionResults) {
    for (const file of raw.testResults) {
      const fileName = path.basename(String(file.filePath ?? file.name ?? ""), ".test.ts");
      for (const ar of file.assertionResults ?? []) {
        const status =
          ar.status === "passed"
            ? "Passed"
            : ar.status === "failed"
              ? "Failed"
              : ar.status === "skipped"
                ? "Skipped"
                : ar.status;
        rows.push({
          TestCaseID: `${meta.idPrefix}-${String(rows.length + 1).padStart(3, "0")}`,
          App: meta.app,
          Module: moduleFromFile(fileName),
          Suite: (ar.ancestorTitles ?? [])[0] ?? "",
          Scenario: [...(ar.ancestorTitles ?? []).slice(1), ar.title].join(" — "),
          FullName: [...(ar.ancestorTitles ?? []), ar.title].join(" › "),
          SourceFile: file.filePath ?? file.name ?? "",
          Status: status,
          DurationMs: ar.duration != null ? Math.round(ar.duration) : "",
          Error: ar.failureMessages?.[0] ? String(ar.failureMessages[0]).slice(0, 500) : "",
          Priority: "High",
          Type: "Unit (automated)",
        });
      }
    }
    return rows;
  }

  if (Array.isArray(raw.files)) {
    for (const file of raw.files) {
      const sourceFile = String(file.filePath ?? file.name ?? "");
      const fileName = path.basename(sourceFile, ".test.ts");
      rows.push(
        ...flattenTasks(file.tasks, [path.basename(fileName)], {
          ...meta,
          fileName,
          sourceFile,
        })
      );
    }
    return rows;
  }

  return flattenTasks(raw.tasks ?? [], [], meta);
}

function buildSummary(rows, label) {
  const passed = rows.filter((r) => r.Status === "Passed").length;
  const failed = rows.filter((r) => r.Status === "Failed").length;
  const skipped = rows.filter((r) => r.Status === "Skipped").length;
  return [
    { Metric: "Suite", Value: label },
    { Metric: "Total tests", Value: rows.length },
    { Metric: "Passed", Value: passed },
    { Metric: "Failed", Value: failed },
    { Metric: "Skipped", Value: skipped },
    {
      Metric: "Pass rate",
      Value: rows.length ? `${Math.round((passed / rows.length) * 100)}%` : "N/A",
    },
    { Metric: "Generated", Value: new Date().toISOString() },
  ];
}

function writeWorkbook(rows, outputPath, sheetLabel) {
  const wb = xlsx.utils.book_new();
  const cols = [
    { wch: 14 },
    { wch: 8 },
    { wch: 28 },
    { wch: 22 },
    { wch: 48 },
    { wch: 56 },
    { wch: 36 },
    { wch: 10 },
    { wch: 10 },
    { wch: 40 },
    { wch: 10 },
    { wch: 18 },
  ];
  const detailWs = xlsx.utils.json_to_sheet(rows, {
    header: [
      "TestCaseID",
      "App",
      "Module",
      "Suite",
      "Scenario",
      "FullName",
      "SourceFile",
      "Status",
      "DurationMs",
      "Error",
      "Priority",
      "Type",
    ],
  });
  detailWs["!cols"] = cols;
  xlsx.utils.book_append_sheet(wb, detailWs, sheetLabel.slice(0, 31));
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(buildSummary(rows, sheetLabel)), "Summary");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  xlsx.writeFile(wb, outputPath);
  return { passed: rows.filter((r) => r.Status === "Passed").length, total: rows.length };
}

if (!fs.existsSync(ADMIN_JSON)) {
  console.error(`Missing ${ADMIN_JSON}. Run: npm run test:renew:json`);
  process.exit(1);
}

const adminRows = parseVitestJson(ADMIN_JSON, { app: "Admin", idPrefix: "REN-UT" });
const vendorRows = parseVitestJson(VENDOR_JSON, { app: "Vendor", idPrefix: "REN-VUT" });

const adminStats = writeWorkbook(adminRows, OUTPUT_ADMIN, "Admin Unit Tests");
console.log(`Admin Excel: ${OUTPUT_ADMIN} (${adminStats.total} tests, ${adminStats.passed} passed)`);

if (vendorRows.length > 0) {
  const wb = xlsx.utils.book_new();
  const allRows = [...adminRows, ...vendorRows];
  const exec = [
    { Metric: "Renewal process — combined unit test report", Value: "" },
    { Metric: "Admin tests", Value: adminRows.length },
    { Metric: "Vendor tests", Value: vendorRows.length },
    { Metric: "Total", Value: allRows.length },
    {
      Metric: "All passed",
      Value: allRows.every((r) => r.Status === "Passed") ? "Yes" : "No",
    },
    { Metric: "Generated", Value: new Date().toISOString() },
  ];
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(exec), "Executive Summary");
  const adminWs = xlsx.utils.json_to_sheet(adminRows);
  const vendorWs = xlsx.utils.json_to_sheet(vendorRows);
  adminWs["!cols"] = [{ wch: 14 }, { wch: 8 }, { wch: 28 }, { wch: 48 }, { wch: 56 }, { wch: 10 }];
  vendorWs["!cols"] = adminWs["!cols"];
  xlsx.utils.book_append_sheet(wb, adminWs, "Admin Unit Tests");
  xlsx.utils.book_append_sheet(wb, vendorWs, "Vendor Unit Tests");
  xlsx.utils.book_append_sheet(
    wb,
    xlsx.utils.json_to_sheet([
      ...buildSummary(adminRows, "Admin"),
      { Metric: "", Value: "" },
      ...buildSummary(vendorRows, "Vendor"),
    ]),
    "Summary"
  );
  xlsx.writeFile(wb, OUTPUT_COMBINED);
  console.log(`Combined Excel: ${OUTPUT_COMBINED}`);
} else {
  console.log("Vendor JSON not found — admin-only workbook written.");
}
