/**
 * QA shareable Excel: Manufacturing Process (unit-level) test cases.
 * Columns: Test Case | Module | Description | Status
 * Output: vendor/docs/manufacturing-process-unit-test-cases.xlsx
 */
import fs from 'node:fs';
import path from 'node:path';
import xlsx from 'xlsx';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs');
const OUT_FILE = path.join(OUT_DIR, 'manufacturing-process-unit-test-cases.xlsx');

const MODULE_LABEL = 'Manufacturing Process (Units)';

const ROWS = [
  ['MPR-01', MODULE_LABEL, 'Validate URN details page loads and the Manufacturing Process tab is available.', ''],
  ['MPR-02', MODULE_LABEL, 'Validate selecting the Manufacturing Process tab shows the section (Add Manufacturing Unit, accordions, footer actions).', ''],
  ['MPR-03', MODULE_LABEL, 'Validate introduction accordions (Energy / Water / Renewable) expand and collapse.', ''],
  ['MPR-04', MODULE_LABEL, 'Validate manufacturing unit panel can expand and collapse (unit header control).', ''],
  ['MPR-05', MODULE_LABEL, 'Validate Add control adds another manufacturing unit row.', ''],
  ['MPR-06', MODULE_LABEL, 'Validate required unit name rules and inline error for too-short or empty names.', ''],
  ['MPR-07', MODULE_LABEL, 'Validate incomplete Energy / Water tables show inline validation (table data required) before save.', ''],
  ['MPR-08', MODULE_LABEL, 'Validate Save & Next Section persists manufacturing process with success feedback when data is valid (API success).', ''],
  ['MPR-09', MODULE_LABEL, 'Validate duplicate or conflicting save from API surfaces an error message to the user.', ''],
  ['MPR-10', MODULE_LABEL, 'Validate editing unit name and numeric fields updates the form state before save.', ''],
  ['MPR-11', MODULE_LABEL, 'Validate Renewable Energy Utilization selector toggles visibility of renewable energy detail tables (Yes vs No).', ''],
];

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function main() {
  ensureDir(OUT_DIR);
  const header = ['Test Case', 'Module', 'Description', 'Status'];
  const sheet = xlsx.utils.aoa_to_sheet([header, ...ROWS]);
  sheet['!cols'] = [{ wch: 12 }, { wch: 36 }, { wch: 100 }, { wch: 14 }];
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, sheet, 'MP unit test cases');
  xlsx.writeFile(wb, OUT_FILE);
  // eslint-disable-next-line no-console
  console.log(`Wrote ${OUT_FILE}`);
}

main();
