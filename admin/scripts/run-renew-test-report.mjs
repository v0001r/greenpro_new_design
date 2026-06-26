/**
 * Runs admin + vendor renew vitest JSON export and generates Excel reports.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ADMIN_ROOT = path.resolve(ROOT, "..");
const VENDOR_ROOT = path.resolve(ADMIN_ROOT, "..", "vendor");
const REPORT_DIR = path.join(ADMIN_ROOT, "playwright-report");

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

fs.mkdirSync(REPORT_DIR, { recursive: true });

console.log("Running admin renew unit tests (JSON)...");
run("npx", ["vitest", "run", "lib/renew", "lib/processManufacturingAggregate.test.ts", "--reporter=json", "--outputFile=playwright-report/renew-vitest-admin.json"], ADMIN_ROOT);

console.log("Running vendor renew unit tests (JSON)...");
run(
  "npx",
  ["vitest", "run", "lib/renew", "--reporter=json", `--outputFile=${path.join(REPORT_DIR, "renew-vitest-vendor.json")}`],
  VENDOR_ROOT
);

console.log("Generating scenario catalog...");
run("node", ["scripts/generate-renew-test-cases.mjs"], ADMIN_ROOT);

console.log("Converting unit results to Excel...");
run("node", ["scripts/vitest-renew-to-excel.mjs"], ADMIN_ROOT);

console.log("Merging full workbook...");
run("node", ["scripts/merge-renew-excel-reports.mjs"], ADMIN_ROOT);

console.log("\nDone. Open: admin/playwright-report/renew-full-test-report.xlsx");
