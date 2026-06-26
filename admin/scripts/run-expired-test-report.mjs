/**
 * Runs expired products vitest JSON export and generates Excel reports.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ADMIN_ROOT = path.resolve(ROOT, "..");
const REPORT_DIR = path.join(ADMIN_ROOT, "playwright-report");

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

fs.mkdirSync(REPORT_DIR, { recursive: true });

console.log("Running expired products unit tests (JSON)...");
run(
  "npx",
  [
    "vitest",
    "run",
    "lib/expiredProducts.test.ts",
    "--reporter=json",
    "--outputFile=playwright-report/expired-vitest-results.json",
  ],
  ADMIN_ROOT
);

console.log("Generating scenario catalog...");
run("node", ["scripts/generate-expired-products-test-cases.mjs"], ADMIN_ROOT);

console.log("Converting unit results to Excel...");
run("node", ["scripts/vitest-expired-to-excel.mjs"], ADMIN_ROOT);

console.log("Merging full workbook...");
run("node", ["scripts/merge-expired-excel-reports.mjs"], ADMIN_ROOT);

console.log("\nDone. Open: admin/playwright-report/expired-full-test-report.xlsx");
