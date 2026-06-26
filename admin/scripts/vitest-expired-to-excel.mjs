/**
 * Converts Vitest JSON for expired products unit tests into Excel.
 * Input: playwright-report/expired-vitest-results.json
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const INPUT_PATH = path.join(ROOT, "playwright-report", "expired-vitest-results.json");
const OUTPUT_PATH = path.join(ROOT, "playwright-report", "expired-unit-test-report.xlsx");

function ensureInput() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(
      `Missing Vitest JSON at ${INPUT_PATH}. Run "npm run test:expired:json" first.`
    );
  }
}

function flattenTasks(tasks, suitePath = []) {
  const rows = [];
  for (const task of tasks ?? []) {
    const name = String(task.name ?? "");
    const pathParts = [...suitePath, name].filter(Boolean);
    if (task.type === "suite" && Array.isArray(task.tasks)) {
      rows.push(...flattenTasks(task.tasks, pathParts));
      continue;
    }
    if (task.type !== "test") continue;
    const fullName = pathParts.join(" › ");
    const result = (task.results ?? [])[0];
    const status = String(result?.status ?? "unknown");
    const mapped =
      status === "pass"
        ? "Passed"
        : status === "fail"
          ? "Failed"
          : status === "skip"
            ? "Skipped"
            : status;
    rows.push({
      TestCaseID: `EXP-UT-${String(rows.length + 1).padStart(3, "0")}`,
      Module: pathParts[0] ?? "Expired Products",
      Scenario: pathParts.slice(1).join(" — ") || name,
      FullName: fullName,
      Status: mapped,
      DurationMs: result?.duration != null ? Math.round(result.duration) : "",
      Error: result?.error?.message ? String(result.error.message).slice(0, 500) : "",
    });
  }
  return rows;
}

ensureInput();
const raw = JSON.parse(fs.readFileSync(INPUT_PATH, "utf8"));
const fileTasks = raw.testResults ?? raw.files ?? [];
let allRows = [];

if (Array.isArray(fileTasks) && fileTasks[0]?.assertionResults) {
  for (const file of fileTasks) {
    for (const ar of file.assertionResults ?? []) {
      allRows.push({
        TestCaseID: `EXP-UT-${String(allRows.length + 1).padStart(3, "0")}`,
        Module: (ar.ancestorTitles ?? [])[0] ?? "Expired Products",
        Scenario: [...(ar.ancestorTitles ?? []).slice(1), ar.title].join(" — "),
        FullName: [...(ar.ancestorTitles ?? []), ar.title].join(" › "),
        Status:
          ar.status === "passed"
            ? "Passed"
            : ar.status === "failed"
              ? "Failed"
              : ar.status === "skipped"
                ? "Skipped"
                : ar.status,
        DurationMs: ar.duration != null ? Math.round(ar.duration) : "",
        Error: ar.failureMessages?.[0] ? String(ar.failureMessages[0]).slice(0, 500) : "",
      });
    }
  }
} else if (Array.isArray(raw.testResults)) {
  for (const file of raw.testResults) {
    allRows.push(...flattenTasks(file.tasks ?? [], [path.basename(String(file.name ?? ""), ".test.ts")]));
  }
} else {
  allRows = flattenTasks(raw.tasks ?? []);
}

const passed = allRows.filter((r) => r.Status === "Passed").length;
const failed = allRows.filter((r) => r.Status === "Failed").length;
const skipped = allRows.filter((r) => r.Status === "Skipped").length;

const summary = [
  { Metric: "Total", Value: allRows.length },
  { Metric: "Passed", Value: passed },
  { Metric: "Failed", Value: failed },
  { Metric: "Skipped", Value: skipped },
  { Metric: "Pass rate", Value: allRows.length ? `${Math.round((passed / allRows.length) * 100)}%` : "N/A" },
];

const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(
  wb,
  xlsx.utils.json_to_sheet(allRows, {
    header: ["TestCaseID", "Module", "Scenario", "FullName", "Status", "DurationMs", "Error"],
  }),
  "Unit Test Results"
);
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(summary), "Summary");
xlsx.writeFile(wb, OUTPUT_PATH);
console.log(`Excel written: ${OUTPUT_PATH}`);
console.log(`Tests: ${allRows.length} (passed ${passed}, failed ${failed}, skipped ${skipped})`);
