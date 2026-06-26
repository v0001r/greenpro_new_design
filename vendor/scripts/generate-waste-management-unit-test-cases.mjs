/**
 * QA shareable Excel: Waste Management (unit-level) test cases — vendor URN details tab.
 * Columns: Test Case | Module | Description | Status
 * Output: vendor/docs/waste-management-unit-test-cases.xlsx
 */
import fs from 'node:fs';
import path from 'node:path';
import xlsx from 'xlsx';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs');
const OUT_FILE = path.join(OUT_DIR, 'waste-management-unit-test-cases.xlsx');

const MODULE_LABEL = 'Waste Management (Units)';

const ROWS = [
  ['WMU-01', MODULE_LABEL, 'Validate URN details page loads and the WASTE MANAGEMENT tab is visible and enabled for the URN.', ''],
  ['WMU-02', MODULE_LABEL, 'Validate opening the Waste Management tab shows section chrome (introduction accordion, Add Waste Management Unit, supporting documents, Previous / Save & Next).', ''],
  ['WMU-03', MODULE_LABEL, 'Validate "Waste Management - Introduction" accordion expands and collapses and shows credits / criteria content when open.', ''],
  ['WMU-04', MODULE_LABEL, 'Validate each waste unit header expands and collapses the unit body (chevron / open state).', ''],
  ['WMU-05', MODULE_LABEL, 'Validate Add adds a second waste management unit row with its own hazardous / non-hazardous sections.', ''],
  ['WMU-06', MODULE_LABEL, 'Validate Delete on a non-first unit opens confirmation; confirming removes that unit from the list (first unit uses reset behaviour when only one unit remains).', ''],
  ['WMU-07', MODULE_LABEL, 'Validate unit name is mandatory and shows inline error for empty name on save.', ''],
  ['WMU-08', MODULE_LABEL, 'Validate unit name min length (3) and max length (75) rules show inline errors as per validation.', ''],
  ['WMU-09', MODULE_LABEL, 'Validate incomplete Hazardous Waste table shows inline alert "Table data is required" before save.', ''],
  ['WMU-10', MODULE_LABEL, 'Validate incomplete Non-Hazardous Waste table shows inline alert "Table data is required" before save.', ''],
  ['WMU-11', MODULE_LABEL, 'Validate hazardous waste reporting year dropdowns (Year 3 → Year 2 → Year 1 cascade) update options and stored values correctly.', ''],
  ['WMU-12', MODULE_LABEL, 'Validate save with missing hazardous waste years shows toast: select valid years for the affected unit.', ''],
  ['WMU-13', MODULE_LABEL, 'Validate per-unit "implementation details" textarea is required; empty value shows inline error "Please fill in the details above."', ''],
  ['WMU-14', MODULE_LABEL, 'Validate any negative numeric entry in hazardous or non-hazardous waste quantity/production/water fields is rejected with a non-negative toast on save.', ''],
  ['WMU-15', MODULE_LABEL, 'Validate hazardous and non-hazardous unit-of-measure dropdowns update labels and submitted payload values.', ''],
  ['WMU-16', MODULE_LABEL, 'Validate calculated read-only rows (specific waste, reduction %) update when underlying numeric inputs change.', ''],
  ['WMU-17', MODULE_LABEL, 'Validate supporting documents Dropzone only accepts PDF / Excel; rejected picks set the standard MP/WM supporting-doc error message.', ''],
  ['WMU-18', MODULE_LABEL, 'Validate a valid PDF or Excel supporting file is listed in the upload table before save.', ''],
  ['WMU-19', MODULE_LABEL, 'Validate removing a not-yet-saved supporting file via delete/confirm removes it from the pending list.', ''],
  ['WMU-20', MODULE_LABEL, 'Validate existing server-side waste supporting documents (if returned on URN) appear in the documents table with correct columns.', ''],
  ['WMU-21', MODULE_LABEL, 'Validate delete of an existing server document (when API succeeds) removes it from the list or shows success feedback per app behaviour.', ''],
  ['WMU-22', MODULE_LABEL, 'Validate Save & Next Section with complete valid data calls process + unit APIs and shows "Waste Management saved successfully".', ''],
  ['WMU-23', MODULE_LABEL, 'Validate API or network failure on save shows an error toast with the server message when available.', ''],
  ['WMU-24', MODULE_LABEL, 'Validate Previous Section navigates back to the Manufacturing Process tab.', ''],
  ['WMU-25', MODULE_LABEL, 'Validate Save & Next Section advances to the next process tab (e.g. Life Cycle Approach) after a successful save when navigation is enabled.', ''],
  ['WMU-26', MODULE_LABEL, 'Validate while submit is in progress the save control shows a loading/disabled state (e.g. "Saving...") and cannot be double-submitted.', ''],
  ['WMU-27', MODULE_LABEL, 'Validate validation errors focus or scroll to the first failing field (unit name, hazardous table, non-hazardous table, or implementation details).', ''],
  ['WMU-28', MODULE_LABEL, 'Validate admin review comments block for the waste-management tab displays when comments exist (regression / review mode).', ''],
];

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function main() {
  ensureDir(OUT_DIR);
  const header = ['Test Case', 'Module', 'Description', 'Status'];
  const sheet = xlsx.utils.aoa_to_sheet([header, ...ROWS]);
  sheet['!cols'] = [{ wch: 12 }, { wch: 36 }, { wch: 105 }, { wch: 14 }];
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, sheet, 'WM unit test cases');
  xlsx.writeFile(wb, OUT_FILE);
  // eslint-disable-next-line no-console
  console.log(`Wrote ${OUT_FILE}`);
}

main();
