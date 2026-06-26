/**
 * QA shareable Excel packs in the same format as existing manufacturing-process unit cases:
 * Columns: Test Case | Module | Description | Status
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "docs");
const HEADER = ["Test Case", "Module", "Description", "Status"];

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function writeWorkbook(fileName, sheetName, rows) {
  const outFile = path.join(OUT_DIR, fileName);
  const ws = xlsx.utils.aoa_to_sheet([HEADER, ...rows]);
  ws["!cols"] = [{ wch: 14 }, { wch: 42 }, { wch: 105 }, { wch: 14 }];
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, sheetName);
  xlsx.writeFile(wb, outFile);
  return outFile;
}

const wasteManagementRows = [
  ["WMG-01", "Waste Management (Vendor URN tab)", "Validate URN details page loads and the WASTE MANAGEMENT tab is visible for eligible URN statuses.", ""],
  ["WMG-02", "Waste Management (Vendor URN tab)", "Validate opening Waste Management shows introduction accordion, Add Waste Management Unit, supporting documents, Previous Section, and Save & Next Section controls.", ""],
  ["WMG-03", "Waste Management (Vendor URN tab)", "Validate Waste Management introduction accordion expands and collapses without layout break.", ""],
  ["WMG-04", "Waste Management (Vendor URN tab)", "Validate each waste unit panel expands/collapses and preserves typed data while toggling.", ""],
  ["WMG-05", "Waste Management (Vendor URN tab)", "Validate Add creates a new waste management unit with independent hazardous and non-hazardous sections.", ""],
  ["WMG-06", "Waste Management (Vendor URN tab)", "Validate deleting a non-first unit shows confirmation and removes only the targeted unit on confirm.", ""],
  ["WMG-07", "Waste Management (Vendor URN tab)", "Validate unit name mandatory validation appears when the unit name is empty on save.", ""],
  ["WMG-08", "Waste Management (Vendor URN tab)", "Validate unit name min/max length rules show inline errors and block invalid save.", ""],
  ["WMG-09", "Waste Management (Vendor URN tab)", "Validate incomplete hazardous waste table shows table-required validation before save.", ""],
  ["WMG-10", "Waste Management (Vendor URN tab)", "Validate incomplete non-hazardous waste table shows table-required validation before save.", ""],
  ["WMG-11", "Waste Management (Vendor URN tab)", "Validate hazardous waste reporting year sequence (Year 3 to Year 1) updates dropdown options correctly.", ""],
  ["WMG-12", "Waste Management (Vendor URN tab)", "Validate save shows error toast when hazardous reporting years are not validly selected.", ""],
  ["WMG-13", "Waste Management (Vendor URN tab)", "Validate implementation details textarea is required per unit and shows inline error when blank.", ""],
  ["WMG-14", "Waste Management (Vendor URN tab)", "Validate negative numeric entries are rejected with the expected non-negative error feedback.", ""],
  ["WMG-15", "Waste Management (Vendor URN tab)", "Validate hazardous and non-hazardous unit-of-measure selectors update UI labels and payload values.", ""],
  ["WMG-16", "Waste Management (Vendor URN tab)", "Validate derived/calculated rows update correctly after changing production and waste values.", ""],
  ["WMG-17", "Waste Management (Vendor URN tab)", "Validate supporting documents upload accepts allowed formats and rejects unsupported files with error.", ""],
  ["WMG-18", "Waste Management (Vendor URN tab)", "Validate deleting a newly added unsaved supporting file removes it from the pending list.", ""],
  ["WMG-19", "Waste Management (Vendor URN tab)", "Validate Save & Next Section with valid data shows success toast and advances to the next tab.", ""],
  ["WMG-20", "Waste Management (Vendor URN tab)", "Validate API save failure shows backend error message and keeps entered form data for retry.", ""],
];

const lifeCycleRows = [
  ["LCA-01", "Life Cycle Approach (Vendor URN tab)", "Validate LIFE CYCLE APPROACH tab is visible and can be opened from process tabs.", ""],
  ["LCA-02", "Life Cycle Approach (Vendor URN tab)", "Validate lifecycle text area loads saved data from URN details response when available.", ""],
  ["LCA-03", "Life Cycle Approach (Vendor URN tab)", "Validate lifecycle text area accepts updates and preserves unsaved draft while remaining on tab.", ""],
  ["LCA-04", "Life Cycle Approach (Vendor URN tab)", "Validate Save & Next Section is disabled or guarded when no lifecycle data is entered.", ""],
  ["LCA-05", "Life Cycle Approach (Vendor URN tab)", "Validate uploading lifecycle assessment report accepts supported files and lists them before save.", ""],
  ["LCA-06", "Life Cycle Approach (Vendor URN tab)", "Validate deleting a newly uploaded unsaved lifecycle file removes it immediately from local list.", ""],
  ["LCA-07", "Life Cycle Approach (Vendor URN tab)", "Validate deleting an existing server lifecycle document marks it for deletion and shows proper feedback.", ""],
  ["LCA-08", "Life Cycle Approach (Vendor URN tab)", "Validate Save & Next Section with valid text or files shows success message: Life Cycle Approach saved successfully.", ""],
  ["LCA-09", "Life Cycle Approach (Vendor URN tab)", "Validate lifecycle API/network failure shows error toast and does not navigate to next tab.", ""],
  ["LCA-10", "Life Cycle Approach (Vendor URN tab)", "Validate Previous Section from lifecycle returns to Waste Management tab.", ""],
  ["LCA-11", "Life Cycle Approach (Vendor URN tab)", "Validate save-in-progress state prevents duplicate submit clicks.", ""],
  ["LCA-12", "Life Cycle Approach (Vendor URN tab)", "Validate admin comments block for life-cycle-approach section appears in review mode when comments exist.", ""],
];

const innovationRows = [
  ["INV-01", "Innovation (Vendor URN tab)", "Validate INNOVATION tab is visible and accessible for eligible URN/payment states.", ""],
  ["INV-02", "Innovation (Vendor URN tab)", "Validate innovation form fields hydrate from server data and render existing uploaded docs.", ""],
  ["INV-03", "Innovation (Vendor URN tab)", "Validate innovation text inputs accept edits and keep local draft before save.", ""],
  ["INV-04", "Innovation (Vendor URN tab)", "Validate innovation document upload accepts allowed files and rejects invalid format with error.", ""],
  ["INV-05", "Innovation (Vendor URN tab)", "Validate removing unsaved uploaded innovation file updates local table immediately.", ""],
  ["INV-06", "Innovation (Vendor URN tab)", "Validate deleting existing innovation document uses confirmation and marks file for deletion until save.", ""],
  ["INV-07", "Innovation (Vendor URN tab)", "Validate Save/Submit action with valid innovation data persists successfully and shows success confirmation.", ""],
  ["INV-08", "Innovation (Vendor URN tab)", "Validate innovation save API failure surfaces backend error and keeps form editable for retry.", ""],
  ["INV-09", "Innovation (Vendor URN tab)", "Validate submit-for-review CTA from quick view/process flow is available only when required tabs are complete.", ""],
  ["INV-10", "Innovation (Vendor URN tab)", "Validate admin comments block for innovation section appears when review comments exist.", ""],
];

const urnListingRows = [
  ["URL-01", "Admin Un-certified Product Listing", "Validate Un-certified Products page loads and fetches list using /api/admin/products/list.", ""],
  ["URL-02", "Admin Un-certified Product Listing", "Validate search filters list by URN, EOI number, product name, and manufacturer text.", ""],
  ["URL-03", "Admin Un-certified Product Listing", "Validate status filter (Pending/Submitted) applies and resets correctly.", ""],
  ["URL-04", "Admin Un-certified Product Listing", "Validate category, sector, state, city, and date-range filters apply only after clicking Apply.", ""],
  ["URL-05", "Admin Un-certified Product Listing", "Validate Reset in filters clears all applied filter criteria and refreshes listing.", ""],
  ["URL-06", "Admin Un-certified Product Listing", "Validate manufacturer row expand/collapse and nested URN row expand/collapse behavior.", ""],
  ["URL-07", "Admin Un-certified Product Listing", "Validate URN-level action navigates to admin URN details quick view page.", ""],
  ["URL-08", "Admin Un-certified Product Listing", "Validate EOI View action opens modal with selected EOI details.", ""],
  ["URL-09", "Admin Un-certified Product Listing", "Validate EOI Edit action enforces name/description/category validation before save.", ""],
  ["URL-10", "Admin Un-certified Product Listing", "Validate successful EOI edit via PUT /product-registration/{id} refreshes data and shows success toast.", ""],
  ["URL-11", "Admin Un-certified Product Listing", "Validate EOI Delete action shows confirmation and on success removes row with success toast.", ""],
  ["URL-12", "Admin Un-certified Product Listing", "Validate invalid/missing product Mongo ID blocks edit/delete and shows proper error message.", ""],
  ["URL-13", "Admin Un-certified Product Listing", "Validate Export downloads file from /api/admin/products/export and handles empty-data export case.", ""],
  ["URL-14", "Admin Un-certified Product Listing", "Validate Add URN action routes to un-certified add product page.", ""],
  ["URL-15", "Admin Un-certified Product Listing", "Validate pagination controls (first/prev/next/last/page number) navigate correctly and preserve active filters.", ""],
];

const urnDetailsRows = [
  ["URD-01", "URN Details Quick View (Vendor + Admin)", "Validate vendor URN details quick-view tab is default/accessible and renders status banner with product status badge.", ""],
  ["URD-02", "URN Details Quick View (Vendor + Admin)", "Validate quick-view action panel shows payment/submit CTA based on proposal approval and registration payment status.", ""],
  ["URD-03", "URN Details Quick View (Vendor + Admin)", "Validate 'Open Payment tab' action from quick view switches tab correctly.", ""],
  ["URD-04", "URN Details Quick View (Vendor + Admin)", "Validate tab access lock behavior by URN status (quick-view/payment only for locked states; all tabs for allowed states).", ""],
  ["URD-05", "URN Details Quick View (Vendor + Admin)", "Validate tabs are horizontally scrollable and tab navigation controls appear when overflow exists.", ""],
  ["URD-06", "URN Details Quick View (Vendor + Admin)", "Validate URN details API loading state appears and clears after data resolve.", ""],
  ["URD-07", "URN Details Quick View (Vendor + Admin)", "Validate API error while loading URN details shows user-facing error and prevents broken tab content rendering.", ""],
  ["URD-08", "URN Details Quick View (Vendor + Admin)", "Validate quick-view area displays key URN identity and product metadata consistently after refresh.", ""],
  ["URD-09", "URN Details Quick View (Vendor + Admin)", "Validate submit-for-review button appears in quick-view panel only when flow conditions are satisfied.", ""],
  ["URD-10", "URN Details Quick View (Vendor + Admin)", "Validate submit-for-review action shows submitting state and prevents double click.", ""],
  ["URD-11", "URN Details Quick View (Vendor + Admin)", "Validate admin-side un-certified URN details route opens successfully from listing and shows correct URN context.", ""],
  ["URD-12", "URN Details Quick View (Vendor + Admin)", "Validate browser refresh on URN details preserves selected URN context and reloads data without redirect loop.", ""],
];

function main() {
  ensureDir(OUT_DIR);
  const written = [
    writeWorkbook("waste-managment-unit-test-cases.xlsx", "Waste Management", wasteManagementRows),
    writeWorkbook("lifecycle-approch-unit-test-cases.xlsx", "Life Cycle Approach", lifeCycleRows),
    writeWorkbook("innovation-unit-test-cases.xlsx", "Innovation", innovationRows),
    writeWorkbook("urn-listing-unit-test-cases.xlsx", "URN Listing", urnListingRows),
    writeWorkbook("urn-details-unit-test-cases.xlsx", "URN Details", urnDetailsRows),
  ];
  for (const file of written) {
    // eslint-disable-next-line no-console
    console.log(`Wrote ${file}`);
  }
}

main();
