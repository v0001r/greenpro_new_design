/**
 * QA shareable Excel: Product Stewardship (unit-level) test cases — vendor + admin URN flows.
 * Columns: Test Case | Module | Description | Status
 * Output: vendor/docs/product-stewardship-unit-test-cases.xlsx
 */
import fs from 'node:fs';
import path from 'node:path';
import xlsx from 'xlsx';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs');
const OUT_FILE = path.join(OUT_DIR, 'product-stewardship-unit-test-cases.xlsx');

const VENDOR = 'Product Stewardship (Vendor URN tab)';
const ADMIN = 'Product Stewardship (Admin URN review)';

const ROWS = [
  ['PSU-01', VENDOR, 'Validate URN details page loads and the PRODUCT STEWARDSHIP tab is visible and enabled for eligible URN statuses.', ''],
  ['PSU-02', VENDOR, 'Validate opening Product Stewardship shows section chrome (introduction accordions, programme table, QM/EPR blocks, Previous / Save & Next Section).', ''],
  ['PSU-03', VENDOR, 'Validate "Product Stewardship - Introduction" accordion expands and collapses and shows credits / criteria content when open.', ''],
  ['PSU-04', VENDOR, 'Validate "Quality Management System" introduction accordion expands and collapses without layout break.', ''],
  ['PSU-05', VENDOR, 'Validate "Add Row" on programme details table inserts a new row with Programme Details and Number Of Programs inputs.', ''],
  ['PSU-06', VENDOR, 'Validate editing programme details and number-of-programs fields updates local state before save.', ''],
  ['PSU-07', VENDOR, 'Validate Delete on a programme row opens confirmation; confirming removes that row from the table (server updates on Save & Next).', ''],
  ['PSU-08', VENDOR, 'Validate duplicate programme rows (same programme name + number of programs) are deduplicated on save.', ''],
  ['PSU-09', VENDOR, 'Validate Stakeholder Education (SEA) supporting-documents Dropzone accepts PDF/Excel only; rejected files show: Only PDF and Excel files are allowed.', ''],
  ['PSU-10', VENDOR, 'Validate a valid SEA supporting file appears in the upload table before save.', ''],
  ['PSU-11', VENDOR, 'Validate removing a not-yet-saved SEA file via delete removes it from the pending list.', ''],
  ['PSU-12', VENDOR, 'Validate Quality Management details textarea accepts text and is included in save payload.', ''],
  ['PSU-13', VENDOR, 'Validate QM supporting-documents Dropzone accepts PDF/Excel only and rejects unsupported formats with error.', ''],
  ['PSU-14', VENDOR, 'Validate EPR implemented details and EPR green packaging details textareas accept input and persist on successful save.', ''],
  ['PSU-15', VENDOR, 'Validate EPR supporting-documents Dropzone accepts PDF/Excel only and lists uploaded files before save.', ''],
  ['PSU-16', VENDOR, 'Validate existing server-side product stewardship documents (SEA / QM / EPR subsections) appear in the correct document tables.', ''],
  ['PSU-17', VENDOR, 'Validate delete of an existing server document queues removal until Save & Next (toast: removed from list; use Save & Next to delete on server).', ''],
  ['PSU-18', VENDOR, 'Validate Save & Next Section with an empty form shows toast: Please fill in at least one field in the form before continuing.', ''],
  ['PSU-19', VENDOR, 'Validate Save & Next Section with valid data calls POST /process-product-stewardship and shows "Product Stewardship saved successfully".', ''],
  ['PSU-20', VENDOR, 'Validate save when data matches server snapshot with no new files shows "Product Stewardship is already up to date" and advances to Innovation tab.', ''],
  ['PSU-21', VENDOR, 'Validate API or network failure on save shows error toast with server message when available and keeps form editable.', ''],
  ['PSU-22', VENDOR, 'Validate Previous Section navigates back to the Life Cycle Approach tab.', ''],
  ['PSU-23', VENDOR, 'Validate successful Save & Next Section advances to the Innovation tab.', ''],
  ['PSU-24', VENDOR, 'Validate while submit is in progress the save control shows "Saving..." and cannot be double-submitted.', ''],
  ['PSU-25', VENDOR, 'Validate leaving Product Stewardship tab without save discards unsaved file picks and reloads saved server fields on return.', ''],
  ['PSU-26', VENDOR, 'Validate admin review comments block for product-stewardship displays when comments exist (regression / review mode).', ''],
  ['PSU-27', ADMIN, 'Validate admin un-certified URN details page shows PRODUCT STEWARDSHIP process tab and opens stewardship content.', ''],
  ['PSU-28', ADMIN, 'Validate admin read-only view displays saved programme details table, quality management text, and EPR text from vendor submission.', ''],
  ['PSU-29', ADMIN, 'Validate admin can expand stewardship introduction accordions (SEA, QM, EPR) and view credits/criteria tables.', ''],
  ['PSU-30', ADMIN, 'Validate admin stewardship supporting documents list renders with preview/download per document subsection (SEA, QM, EPR).', ''],
  ['PSU-31', ADMIN, 'Validate admin review panel for product-stewardship section is available when review workflow is active.', ''],
];

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function main() {
  ensureDir(OUT_DIR);
  const header = ['Test Case', 'Module', 'Description', 'Status'];
  const sheet = xlsx.utils.aoa_to_sheet([header, ...ROWS]);
  sheet['!cols'] = [{ wch: 12 }, { wch: 40 }, { wch: 105 }, { wch: 14 }];
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, sheet, 'PS unit test cases');
  xlsx.writeFile(wb, OUT_FILE);
  // eslint-disable-next-line no-console
  console.log(`Wrote ${OUT_FILE}`);
}

main();
